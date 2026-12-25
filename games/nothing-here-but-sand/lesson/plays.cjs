'use strict';
// The example rounds of the lesson. Seed 201, island 1, worth 6 gold. The chest is under Parson's Toe.
// True clues: Ana "There is a skull." Ben "There is a palm tree." Cleo "It is north of the river." Dov "It is on the shore."
const ANA = 0, BEN = 1, CLEO = 2, DOV = 3, ALL = [ANA, BEN, CLEO, DOV], SEED = 201;
const CRAB = 0, WIDOW = 1, PARSON = 3, MUTTON = 4, HERMIT = 5, LOST = 7, COOK = 10; // spots

module.exports = (t) => {
  const none = () => {};
  const must = (ok, what) => { if (!ok) throw new Error('The lesson needs: ' + what); };
  // One captain writes a bottle. card is 'own', or the exact wording of a forgery that the game has dealt
  const write = (seat, to, spot, card = 'own', snap = none) => {
    t.act(seat, { type: 'address', to, spot }); snap();
    const c = t.phone(seat).write.cards.find((x) => (card === 'own' ? x.id === 'own' : x.kind === 'forged' && x.clue.text === card));
    must(c, `the card "${card}"`); t.act(seat, { type: 'seal', card: c.id });
  };
  const allReady = () => ALL.forEach((i) => t.act(i, { type: 'ready', on: true }));
  const allPeek = () => ALL.forEach((i) => t.act(i, { type: 'peekDone' }));
  const digs = (spots, first = none) => ALL.forEach((i) => { t.act(i, { type: 'dig', spot: spots[i] }); if (!i) first(); });

  // Robots play on. At the peek the table waits for all four until the end, so there everybody taps
  const playTo = (test) => { while (!test(t.table())) { t.until((v) => test(v) || v.phase === 'peek'); if (t.table().phase === 'peek') { allPeek(); t.wait(); } } };

  // Day 1. Ana and Ben share an empty hole, Cleo finds the chest alone and lies, Dov digs sand
  function dayOne(snap = none) {
    t.game(SEED); snap('harbour');
    ALL.forEach((i) => t.act(i, { type: 'aboard' })); snap('island');
    must(t.phone(ANA).spotsLeft === 6 && t.phone(ANA).clue.text === 'There is a skull.', 'six skulls for Ana');
    t.wait(); snap('d1-write');
    write(ANA, BEN, LOST, 'own', () => snap('d1-ana-cards')); snap('d1-ana-sealed');
    write(BEN, CLEO, WIDOW); write(CLEO, DOV, CRAB);
    write(DOV, ANA, COOK, 'It is south of the river.', () => snap('d1-dov-cards'));
    snap('d1-delivery');
    t.wait(); snap('d1-parrot'); must(t.table().gossips[0].text === 'At least one clue today is FORGED!', 'the forged parrot line');
    t.wait(); snap('d1-talk'); allReady(); snap('d1-dig');
    digs([LOST, LOST, PARSON, CRAB], () => snap('d1-ana-digs')); snap('d1-march');
    t.wait(); snap('d1-dug');
    t.wait(); snap('d1-peek'); allPeek();
    t.wait(); snap('d1-cleo-asked'); t.act(CLEO, { type: 'speak', line: 'sand' }); snap('d1-cleo-says-sand');
    t.wait(); snap('d1-dov-asked'); t.act(DOV, { type: 'speak', line: 'sand' }); snap('d1-dov-says-sand');
    t.wait(); snap('d1-sunset'); t.wait(); snap('d2-write');
  }
  // Day 2 up to the shovels. Cleo invites Ana with their true clue, and every clue is genuine
  function dayTwo(snap = none) {
    write(ANA, CLEO, COOK); write(BEN, DOV, MUTTON);
    write(CLEO, ANA, PARSON, 'own', () => snap('d2-cleo-cards')); snap('d2-cleo-sealed'); write(DOV, BEN, WIDOW); snap('d2-delivery');
    t.wait(); snap('d2-parrot'); must(t.table().gossips[1].text === 'Every clue today is genuine! Disgusting.', 'the honest parrot line');
    t.wait(); snap('d2-talk');
    const [south, north] = t.phone(ANA).bottlesIn;
    must(south.clue.text === 'It is south of the river.' && north.clue.text === 'It is north of the river.', 'Ana has north against south');
    t.act(ANA, { type: 'switch', bottle: north.id, on: true }); snap('d2-ana-map-north'); must(t.phone(ANA).spotsLeft === 3, 'three spots left');
    allReady(); snap('d2-dig');
  }

  // 1. The continuous example
  dayOne(t.snap); dayTwo(t.snap);
  digs([PARSON, MUTTON, PARSON, WIDOW]); t.snap('d2-march');
  t.wait(); t.snap('d2-raised');
  t.wait(); t.snap('inquest-chest');
  for (let i = 1; i <= 4; i++) { t.wait(); t.snap('inquest-clue-' + i); }
  t.wait(); t.snap('inquest-bottles-d1'); t.wait(); t.snap('inquest-bottles-d2');
  t.wait(); t.snap('inquest-last-holes');
  t.wait(); t.snap('inquest-dov-honest'); t.wait(); t.snap('inquest-cleo-lied');
  t.wait(); t.snap('scores');

  // 2. The same day 2, but Ana lets it slip and Ben comes along
  dayOne(); dayTwo(); digs([PARSON, PARSON, PARSON, WIDOW]); t.snap('three-march'); t.wait(); t.snap('three-raised'); t.wait(); t.snap('three-chest');
  // 3. The same day 2, and all four turn up
  dayOne(); dayTwo(); digs([PARSON, PARSON, PARSON, PARSON]); t.snap('four-march'); t.wait(); t.snap('four-monkeys'); t.wait(); t.snap('four-chest');

  // 4. Cleo trusts nobody, says "sand" every day and stands on the chest alone until the tide comes
  dayOne();
  write(ANA, CLEO, COOK); write(BEN, DOV, MUTTON); write(CLEO, ANA, WIDOW); write(DOV, BEN, WIDOW);
  t.wait(); t.wait(); allReady(); digs([HERMIT, MUTTON, PARSON, WIDOW]); t.wait(); t.wait(); allPeek(); t.snap('tide-d2-peek');
  t.until((v) => v.phase === 'spotlight' && v.speaker.seat === CLEO && !v.speaker.said); t.act(CLEO, { type: 'speak', line: 'sand' }); t.snap('tide-d2-cleo-says-sand');
  t.until((v) => v.phase === 'bottle' && v.day === 3); t.snap('tide-d3-write');
  write(ANA, BEN, COOK); write(BEN, CLEO, WIDOW); write(CLEO, DOV, CRAB); write(DOV, ANA, WIDOW);
  t.wait(); t.wait(); allReady(); digs([COOK, WIDOW, PARSON, CRAB]); t.snap('tide-d3-march'); t.wait(); t.snap('tide-d3-dug');
  t.wait(); t.snap('tide-chest-gone'); must(t.table().inquest.chest.sympathy === CLEO, 'Cleo alone when the tide comes');
  t.until((v) => v.phase === 'inquest-scores'); t.snap('tide-scores');

  // 5. The voyage from the continuous example, played to the end
  dayOne(); dayTwo(); digs([PARSON, MUTTON, PARSON, WIDOW]);
  playTo((v) => v.phase === 'island' && v.voyage.island === 2); t.snap('island-2');
  playTo((v) => v.phase === 'island' && v.voyage.island === 3); t.snap('island-3');
  playTo((v) => v.phase === 'inquest-scores' && v.voyage.island === 3); t.snap('final-scores');
  while (!t.over()) t.wait(); t.snap('crowned');
};
