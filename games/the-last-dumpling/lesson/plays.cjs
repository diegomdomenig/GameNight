'use strict';
// The example rounds of the Last Dumpling lesson
const round = (t, p, truth, claim, grabs) => {
  const cook = t.table().cook;
  t.edit((s) => { s.truth = truth; }); t.snap(p + '-peek');
  t.act(cook, { type: 'claim', number: claim }); t.snap(p + '-grab');
  grabs.forEach((number, seat) => t.act(seat, { type: 'grab', number })); t.snap(p + '-hands');
  t.wait(); t.snap(p + '-lid'); t.wait(); t.snap(p + '-eat'); t.wait();
};
module.exports = (t) => {
  t.game(5); t.edit((s) => { s.first = 0; }); // Ana cooks first
  round(t, 'r1', 9, 12, [2, 3, 3, 4]);  // the lie: 12 grabbed, only 9 there
  round(t, 'r2', 12, 12, [3, 4, 2, 2]); // the truth: 11 grabbed, 12 there
  t.until((v) => v.phase === 'end'); t.snap('end');
};
