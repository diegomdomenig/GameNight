'use strict';
// The example game of the lesson: one whole game through the real rules, then the first trial once more with other votes.
// Ana works for Baron Bleat, Ben for Maestro Grumbold, Cleo for Duke Drafty, Dov for Abbess Prudence.
const { PATRONS } = require('../game.js');
const [ANA, BEN, CLEO, DOV] = [0, 1, 2, 3], ALL = [ANA, BEN, CLEO, DOV];
const WORK_FOR = ['bleat', 'grumbold', 'drafty', 'prudence'];

module.exports = (t) => {
  let filming = true;
  const snap = (label) => { if (filming) t.snap(label); };
  const everyone = (type) => ALL.forEach((i) => t.act(i, { type }));
  const offer = (seat, ornament, amount) => t.act(seat, { type: 'setBribe', ornament, amount });
  const send = (seat, what) => { const left = t.phone(seat).sides.left; t.act(seat, { type: 'sack', side: left === what ? 'left' : 'right' }); };
  const master = () => t.table().master;
  const must = (ok, what) => { if (!ok) throw new Error('The lesson expects: ' + what); };

  // From the phase 'round' to the first moment of the reveal (the cloth). With a name it also takes the pictures <name>-storey-lands and <name>-sacks-open
  function quick(bribes, build, sand, name) {
    t.wait(); // the Master Builder is named, haggling opens
    bribes.forEach((b) => offer(...b));
    ALL.filter((i) => i !== master()).forEach((i) => t.act(i, { type: 'offerFinal' }));
    t.act(master(), { type: 'build', a: build[0], b: build[1] });
    if (name) snap(`${name}-storey-lands`);
    t.wait(); // the storey has landed
    if (name) snap(`${name}-sacks-open`);
    ALL.forEach((i) => send(i, sand.includes(i) ? 'sand' : 'mortar'));
  }
  const count = () => { for (let i = 0; i < 5; i++) t.wait(); }; // four sacks, then the count
  const look = (player, says) => { t.act(master(), { type: 'inspect', player }); t.act(master(), { type: 'declare', says }); };

  function toFirstVote() {
    t.game(342);
    t.edit((s) => { s.players.forEach((p, i) => { p.patron = PATRONS.findIndex((x) => x.key === WORK_FOR[i]); }); });
    snap('patrons');
    everyone('ready');
    everyone('ready');

    // Round 1, Dov is the Master Builder
    must(master() === DOV, 'Dov builds first'); snap('r1-dov-is-master');
    t.wait(); snap('r1-haggle-open');
    offer(ANA, 'goat', 2); snap('r1-ana-offers-2-goat');
    offer(BEN, 'gargoyle', 1); snap('r1-ben-offers-1-gargoyle');
    offer(CLEO, 'window', 2); snap('r1-cleo-offers-2-window');
    offer(ANA, 'goat', 4); snap('r1-ana-raises-to-4');
    [ANA, BEN, CLEO].forEach((i) => t.act(i, { type: 'offerFinal' })); snap('r1-dov-picks');
    t.act(DOV, { type: 'build', a: 'goat', b: 'window' }); snap('r1-storey-lands');
    t.wait(); snap('r1-sacks-open');
    send(BEN, 'sand'); snap('r1-ben-has-sent');
    send(CLEO, 'sand'); snap('r1-cleo-has-sent');
    send(ANA, 'mortar'); send(DOV, 'mortar'); snap('r1-sacks-shuffled');
    ['mortar', 'mortar', 'sand', 'sand'].forEach((k, i) => { t.wait(); snap(`r1-sack-${i + 1}-${k}`); });
    t.wait(); snap('r1-two-sacks-of-sand');
    t.wait(); snap('r1-whose-sack');
    t.act(DOV, { type: 'inspect', player: CLEO }); must(t.phone(DOV).truth === 'sand', 'Cleo sent sand'); snap('r1-dov-looks-in-cleos');
    t.act(DOV, { type: 'declare', says: 'mortar' }); snap('r1-dov-says-mortar');
    t.wait(); snap('r2-ana-is-master');

    // Round 2: a miracle
    quick([[CLEO, 'bell', 1], [DOV, 'saint', 2]], ['goat', 'bell'], [], 'r2'); snap('r2-sacks-shuffled');
    for (let i = 1; i <= 4; i++) { t.wait(); snap(`r2-sack-${i}-mortar`); }
    t.wait(); must(t.table().cracks === 0, 'both cracks are mended'); snap('r2-miracle');
    t.wait();
    // Round 3: three sacks of sand
    quick([[CLEO, 'window', 1], [DOV, 'organ', 2]], ['gargoyle', 'organ'], [BEN, CLEO, DOV]); count(); t.wait();
    look(DOV, 'sand'); t.wait();
    // Round 4: three more
    quick([[ANA, 'bell', 2], [BEN, 'gargoyle', 2]], ['bell', 'gargoyle'], [ANA, BEN, CLEO]); count(); t.wait();
    look(BEN, 'sand'); t.wait();
    // Round 5: it falls
    must(t.table().cracks === 6 && master() === DOV, 'six cracks, Dov builds'); snap('r5-six-cracks');
    quick([[CLEO, 'window', 3], [ANA, 'goat', 1]], ['window', 'saint'], [CLEO, DOV], 'r5'); snap('r5-sacks-shuffled');
    ['mortar', 'mortar', 'sand', 'sand'].forEach((k, i) => { t.wait(); snap(`r5-sack-${i + 1}-${k}`); });
    t.wait(); must(t.table().cracks === 8, 'eight cracks'); snap('r5-eight-cracks');
    t.wait(); snap('r5-collapse');
    t.wait(); snap('r5-one-more-has-to-go');
    t.act(DOV, { type: 'rubble', ornament: 'bell' }); snap('r5-bell-falls');
    t.wait(); look(ANA, 'mortar');
    t.wait(); snap('trial-opens');
    everyone('ready'); snap('trial-talk');
    everyone('ready'); snap('trial-vote');
  }
  function verdict(votes, name) {
    votes.forEach((player, seat) => t.act(seat, { type: 'vote', player })); snap(`${name}-votes`);
    t.wait(); snap(`${name}-sand-book`);
    t.wait(); snap(`${name}-stamp`);
    t.wait(); snap(`${name}-coins`);
  }

  toFirstVote();
  verdict([BEN, CLEO, BEN, BEN], 'blame-ben');
  must(t.table().verdict.change.join() === '-2,6,-2,-2', 'Ben gets six');
  t.wait();

  // Rounds 6 to 8, the last trial, payday
  quick([[CLEO, 'window', 2], [DOV, 'saint', 3]], ['bell', 'saint'], [BEN]); count(); t.wait(); look(BEN, 'sand'); t.wait();
  quick([[ANA, 'goat', 3], [DOV, 'saint', 2]], ['gargoyle', 'goat'], [BEN, CLEO]); count(); t.wait(); look(CLEO, 'sand'); t.wait();
  quick([[DOV, 'organ', 3], [ANA, 'bell', 1]], ['bell', 'organ'], [BEN], 'r8'); count(); t.wait(); look(BEN, 'sand'); t.wait();
  snap('last-trial');
  everyone('ready');
  verdict([BEN, CLEO, BEN, BEN], 'last-trial');
  t.wait(); snap('payday-purses');
  t.wait(); snap('payday-ana-patron');
  t.wait(); snap('payday-ana-ornaments');
  for (let i = 0; i < 6; i++) t.wait();
  snap('payday-all-ornaments');
  t.wait(); snap('payday-ana-wish');
  for (let i = 0; i < 3; i++) t.wait();
  snap('payday-all-wishes');
  t.wait(); snap('payday-totals');
  t.wait(); snap('the-end');
  must(t.over().winners.join() === '0', 'Ana wins');

  // The same first trial, but the table blames the right one
  filming = false; toFirstVote(); filming = true;
  verdict([CLEO, CLEO, BEN, CLEO], 'blame-cleo');
  must(t.table().verdict.change.join() === '3,3,-9,3', 'Cleo pays nine');
};
