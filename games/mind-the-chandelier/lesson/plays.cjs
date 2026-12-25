'use strict';
// The example evening of the lesson: one whole game, played through the real rules, without a single edited state.
// The snap labels follow the beats in script.md.
const ANA = 0, BEN = 1, CLEO = 2, DOV = 3;

module.exports = (t) => {
  const id = (short) => t.table().pieces.find((p) => p.short === short).id;
  const phase = (name) => { const now = t.table().phase; if (now !== name) throw new Error(`Expected ${name}, but it is ${now}`); };
  const bids = (list) => { for (const [seat, amount] of list) t.act(seat, { type: 'bid', amount }); };
  // A whole sale without snaps, from the pitch to the folded letter
  function sale(seller, list) {
    phase('pitch'); t.act(seller, { type: 'donePitch' }); bids(list); phase('sold');
    const { buyer } = t.table().sale; t.wait(); if (buyer == null) return;
    t.act(buyer, { type: 'openLetter' }); t.wait(); t.wait();
  }
  const insure = (seat, ...pieces) => t.act(seat, { type: 'insure', pieces: pieces.map(id) });
  const nominate = (seat, piece) => t.act(seat, { type: 'nominate', piece: id(piece) });
  const pull = (seat, piece) => t.act(seat, { type: 'pull', piece: id(piece) });

  // ---------- round 1: Ben sells Ana a forgery, and Ana makes money on it ----------
  t.game(1165).snap('intro');
  t.wait().snap('deal');
  t.wait().snap('pitch-ben-sells-horse');
  t.act(BEN, { type: 'donePitch' }).snap('bid-horse-open');
  t.act(CLEO, { type: 'bid', amount: 3 }).act(DOV, { type: 'bid', amount: 4 }).snap('bid-horse-two-sealed');
  t.act(ANA, { type: 'bid', amount: 5 }).snap('sold-horse-to-ana-5');
  t.wait().snap('letter-ana-sealed');
  t.act(ANA, { type: 'openLetter' }).snap('letter-ana-open-forgery');
  t.wait().snap('letter-ana-folded');
  t.wait().snap('pitch-cleo-sells-bust');
  sale(CLEO, [[ANA, 2], [BEN, 0], [DOV, 4]]);
  t.snap('pitch-dov-sells-boot');
  sale(DOV, [[ANA, 2], [BEN, 3], [CLEO, 4]]);
  t.snap('pitch-ana-sells-birdcage');
  t.act(ANA, { type: 'donePitch' }); bids([[BEN, 2], [CLEO, 3], [DOV, 0]]); t.snap('sold-birdcage-to-cleo-3');
  t.wait().act(CLEO, { type: 'openLetter' }).wait().wait();
  phase('insure'); t.snap('insure-open');
  insure(ANA, 'rocking horse').snap('insure-ana-signed-horse');
  insure(CLEO, 'riding boot').snap('insure-cleo-signed-boot');
  insure(BEN, 'fishing trophy'); insure(DOV, 'bust');
  phase('nominate'); t.snap('nominate-open');
  nominate(BEN, 'birdcage').snap('nominate-ben-birdcage');
  nominate(DOV, 'rocking horse'); nominate(CLEO, 'rocking horse'); nominate(ANA, 'birdcage');
  phase('draw'); t.snap('draw-pins');
  t.wait().snap('draw-placed');
  t.wait().snap('question-1');
  t.wait().snap('question-2');
  t.wait().snap('ropes-open');
  pull(BEN, 'birdcage').snap('ropes-ben-pulled-birdcage');
  pull(DOV, 'rocking horse').snap('fall-counts-one-each');
  t.wait().snap('fall-hold');
  t.wait().snap('fall-crash-both');
  for (const n of [1, 2]) for (const step of ['truth', 'policy', 'pay']) t.wait().snap(`wreck-${n}-${step}`);
  t.wait().snap('round-1-end');

  // ---------- round 2: Dov saves two coins, sends a bribe, and is betrayed ----------
  t.wait().snap('round-2-deal');
  t.wait();
  sale(CLEO, [[ANA, 2], [BEN, 3], [DOV, 0]]);   // mantel clock
  sale(DOV, [[ANA, 0], [BEN, 0], [CLEO, 2]]);   // soup tureen
  sale(ANA, [[BEN, 5], [CLEO, 4], [DOV, 6]]);   // swan
  phase('pitch'); t.act(BEN, { type: 'donePitch' }); bids([[ANA, 3], [CLEO, 4], [DOV, 5]]);
  t.snap('round-2-sold-lute-to-dov-5');
  t.wait().act(DOV, { type: 'openLetter' }).snap('round-2-letter-dov-genuine');
  t.wait().wait();
  phase('insure'); t.snap('round-2-insure-open');
  insure(DOV, 'swan').snap('round-2-insure-dov-swan-only');
  insure(ANA, 'gravy boat'); insure(BEN, 'mantel clock'); insure(CLEO, 'soup tureen');
  nominate(ANA, 'lute'); nominate(BEN, 'lute'); nominate(CLEO, 'lute'); nominate(DOV, 'riding boot');
  phase('draw'); t.wait().snap('round-2-draw-placed');
  t.wait().snap('round-2-question-dov');
  const note = t.phone(DOV).envelopes.notes.indexOf('Smash the riding boot.');
  t.act(DOV, { type: 'envelope', to: BEN, amount: 3, note }).snap('round-2-envelope-dov-to-ben-3');
  t.wait().snap('round-2-question-cleo');
  t.wait().snap('round-2-ropes-open');
  pull(BEN, 'lute').snap('round-2-ropes-ben-pulled-lute');
  pull(ANA, 'lute').snap('round-2-fall-counts-two-none');
  t.wait().snap('round-2-fall-hold');
  t.wait().snap('round-2-fall-crash-lute');
  for (const step of ['truth', 'policy', 'pay']) t.wait().snap(`round-2-wreck-${step}`);
  t.wait().snap('round-2-end');

  // ---------- round 3, quickly, and the end of the evening ----------
  t.wait().snap('round-3-deal');
  t.wait();
  sale(DOV, [[ANA, 5], [BEN, 4], [CLEO, 0]]);   // globe
  sale(ANA, [[BEN, 2], [CLEO, 3], [DOV, 0]]);   // elephant
  sale(BEN, [[ANA, 3], [CLEO, 2], [DOV, 0]]);   // urn
  sale(CLEO, [[ANA, 5], [BEN, 7], [DOV, 4]]);   // teapot
  insure(ANA, 'globe'); insure(BEN, 'teapot'); insure(CLEO, 'riding boot'); insure(DOV, 'swan');
  nominate(ANA, 'mantel clock'); nominate(BEN, 'elephant'); nominate(CLEO, 'mantel clock'); nominate(DOV, 'elephant');
  t.wait().wait().wait().wait();
  phase('ropes'); pull(ANA, 'elephant'); pull(DOV, 'elephant');
  while (t.table().phase !== 'valuation') t.wait();
  while (t.table().phase === 'valuation') { const v = t.table(), p = v.tapped[v.index]; t.snap(`value-${v.pieces.find((x) => x.id === p.piece).short.replace(/ /g, '-')}-${p.truth}`); t.wait(); }
  while (t.table().phase === 'awards') t.wait();
  t.snap('purses');
  t.wait().snap('results');
};
