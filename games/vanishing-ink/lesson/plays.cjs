'use strict';
// The example rounds of the Vanishing Ink lesson. Seats: 0 Ana, 1 Ben, 2 Cleo, 3 Dov.
// Places: 1 Ana and Ben, 2 Ben and Cleo, 3 Cleo and Dov, 4 Ana and Dov, 5 Ana and Cleo, 6 Ben and Dov.
const SEED = 325; // Ben is richest on the table at the end, and Ana's patron still makes Ana the winner
const PATRONS = ['tea', 'silk', 'spice', 'amber'];
const TWISTS = [{ id: 'quiet', good: null }, { id: 'gold', good: 'tea' }, { id: 'honesty', good: null }, { id: 'judge', good: null }];
const ROUND1 = [
  ['silk', 'tea', 'tea', 'spice', 'wine'],
  ['silk', 'silk', 'tea', 'spice', 'amber'],
  ['tea', 'spice', 'amber', 'amber', 'wine'],
  ['silk', 'spice', 'amber', 'wine', 'wine'],
];
const ROUND2 = [
  ['silk', 'spice', 'amber', 'amber', 'wine'],
  ['spice', 'spice', 'amber', 'wine', 'wine'],
  ['silk', 'tea', 'tea', 'amber', 'wine'],
  ['silk', 'silk', 'tea', 'tea', 'spice'],
];
const one = (good) => ({ cards: [good], coins: 0 });

module.exports = (t) => {
  let pre = '';
  const snap = (label) => t.snap(pre + label);
  const first = (label) => { if (!pre) snap(label); }; // the replays of round 1 start the same way, so those moments are kept once
  const rev = (place) => t.table().places[place - 1].rev;
  const offer = (seat, place, give, get, ink) => t.act(seat, { type: 'offer', place, rev: rev(place), give: one(give), get: one(get), ink });
  const agree = (seat, place, ink) => t.act(seat, { type: 'agree', place, rev: rev(place), ink });
  const done = (...seats) => seats.forEach((seat) => t.act(seat, { type: 'setDone', on: true, phase: t.table().phase }));
  const accuse = (seat, place, signer) => t.act(seat, { type: 'candlePick', place, signer });
  // Waits for the shuffled hands, but puts the lesson's own hands in the crate first
  const deal = (hands) => { t.edit((s) => { s.next4 = hands.map((h) => h.slice()); }); t.wait(); };

  function start() {
    t.game(SEED).edit((s) => { s.patrons = PATRONS.slice(); s.twists = TWISTS.map((x) => ({ ...x })); });
    first('patron');
    [0, 1, 2, 3].forEach((i) => t.act(i, { type: 'ready' }));
    first('round1-card'); deal(ROUND1); first('round1-goods');
    t.wait(); first('round1-market-open');
  }
  // Round 1 up to the darkness: Ana and Ben swap honestly, Cleo and Dov sign as told
  function firstDeals(cleoInk) {
    offer(0, 1, 'silk', 'tea', 'real'); first('ana-offers-ben');
    agree(1, 1, 'real'); first('ana-ben-signed');
    offer(3, 3, 'amber', 'wine', 'vanishing'); first('dov-offers-cleo');
    agree(2, 3, cleoInk); snap('cleo-dov-signed');
    done(0, 1, 2, 3); first('who-is-lying');
  }
  // One snap per step of the reveal of one contract, from its lift to the moving goods
  function reveal(name) { for (const step of ['lift', 'first', 'second', 'move']) { snap(`${name}-${step}`); t.wait(); } }
  const SELLERS = ['ana', 'ben', 'cleo', 'dov'];
  function sellAll() { for (const who of SELLERS) { snap(`${who}-sells`); t.wait(); } }

  // ---------- The round, step by step. Cleo catches Dov
  start(); firstDeals('real');
  accuse(2, 3, 3); snap('cleo-picks-dov');
  done(2); snap('cleo-locked'); done(0, 1, 3); snap('candle-slides');
  t.wait(); snap('candle-burns'); t.wait(); snap('dov-is-fake'); t.wait();
  reveal('ana-ben');
  sellAll();
  snap('dov-pays-cleo'); t.wait(); snap('ink-counted'); t.wait(); snap('round1-sums');
  [0, 1, 2, 3].forEach((i) => t.act(i, { type: 'next' }));

  // ---------- Round 2 of the same evening: Ben promises one amber twice, Dov accuses the wrong signature
  snap('round2-card'); deal(ROUND2); snap('round2-goods'); t.wait(); snap('round2-market-open');
  offer(1, 2, 'amber', 'wine', 'vanishing'); agree(2, 2, 'real'); snap('ben-promises-cleo');
  offer(0, 1, 'spice', 'amber', 'real'); snap('ana-asks-ben');
  agree(1, 1, 'real'); snap('red-line');
  done(0, 1, 2, 3); snap('red-who-is-lying');
  accuse(3, 1, 1); snap('dov-picks-ben');
  done(0, 1, 2, 3); snap('red-candle-slides');
  t.wait(); snap('red-candle-burns'); t.wait(); snap('ben-is-real'); t.wait();
  while (t.table().phase === 'reveal') { const r = t.table().reveal; snap(`red-${r.place === 1 ? 'ana' : 'cleo'}-${r.step}`); t.wait(); }

  // ---------- The rest of that evening, played by the robots
  t.until((v) => v.round === 4 && v.phase === 'deal'); snap('round4-card');
  t.until((v) => v.round === 4 && v.phase === 'bargain'); snap('round4-market-open');
  t.until((v) => v.phase === 'unmask');
  while (t.table().phase === 'unmask') { const u = t.table().unmask; snap(`unmask-${SELLERS[u.seat]}-${u.step}`); t.wait(); }
  snap('winner');

  // ---------- The same round 1, but nobody accuses Dov
  pre = 'nobody-'; start(); firstDeals('real');
  done(0, 1, 2, 3); snap('trusts-everyone');
  for (let i = 0; i < 4; i++) t.wait();
  reveal('cleo-dov');
  sellAll();
  t.wait(); snap('sums');

  // ---------- The same round 1, but Cleo signs in vanishing ink too
  pre = 'both-'; start(); firstDeals('vanishing');
  done(0, 1, 2, 3);
  for (let i = 0; i < 4; i++) t.wait();
  reveal('cleo-dov');
};
