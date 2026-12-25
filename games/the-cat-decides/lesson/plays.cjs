'use strict';
// The example rounds of the lesson for The Cat Decides
const round = (t, p, cards) => { // one snap for each step: r1-pick, r1-down0..2, r1-flip, r1-cancel, r1-call, r1-move or r1-lap
  t.snap(p + '-pick');
  cards.forEach((card, i) => { t.act(i, { type: 'play', card }); if (i < 3) t.snap(`${p}-down${i}`); });
  while (!['pick', 'deal'].includes(t.table().phase)) { t.snap(`${p}-${t.table().phase}`); t.wait(); }
};
module.exports = (t) => {
  t.game(49); // this one ends with Cleo and Dov level on two laps, Cleo last
  t.snap('intro'); t.wait();
  round(t, 'r1', [4, 3, 2, 6]); // Dov calls: one step
  round(t, 'r2', [7, 7, 3, 5]); // the sevens cancel, Dov's five calls: onto their lap
  t.snap('r3-pick');
  t.until((v) => v.phase === 'last' && v.hand === 1); while (t.table().phase !== 'deal') t.wait();
  t.snap('h2-deal');
  t.until((v) => v.phase === 'end'); t.snap('end');
};
