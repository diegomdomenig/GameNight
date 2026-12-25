'use strict';
// The example rounds of the Room for Two lesson
const { QUESTIONS } = require('../game.js');
const FIRST = ['Something you should never put in a dishwasher', 'The worst thing to spill on a white carpet', 'The worst thing to run out of'];
const all = (t, fn) => [0, 1, 2, 3].forEach(fn);
// Everybody packs, then the suitcases open one by one: r1-open1 to r1-open4
function round(t, p, answers, order) {
  t.snap(p + '-write');
  all(t, (i) => { t.act(i, { type: 'answer', text: answers[i] }); t.snap(`${p}-sent${i}`); });
  t.edit((s) => { s.order = order; });
  for (let n = 1; n <= 4; n++) { t.wait(); t.snap(`${p}-open${n}`); }
  t.wait(); t.snap(p + '-same');
}
const board = (t, p) => { t.snap(p + '-board'); t.wait(); t.snap(p + '-score'); };
module.exports = (t) => {
  t.game(15);
  t.edit((s) => { const mine = FIRST.map((q) => QUESTIONS.findIndex((x) => x.q === q)); s.deck = [...mine, ...s.deck.filter((d) => !mine.includes(d))].slice(0, 12); });
  round(t, 'r1', ['cat', 'knife', 'cat', 'phone'], [1, 0, 3, 2]); t.wait(); board(t, 'r1'); t.wait();
  round(t, 'r2', ['red wine', 'red wine', 'red wine', 'coffee'], [0, 1, 2, 3]); t.wait(); board(t, 'r2'); t.wait();
  round(t, 'r3', ['coffee', 'toilet paper', 'loo roll', 'money'], [0, 1, 3, 2]);
  t.act(2, { type: 'same', a: 1, b: 2 }); t.snap('r3-vote');
  t.act(1, { type: 'vote', yes: true }); t.snap('r3-vote1');
  t.act(3, { type: 'vote', yes: false }); t.snap('r3-vote3');
  t.act(0, { type: 'vote', yes: true }); t.snap('r3-verdict');
  t.wait(); t.wait(); board(t, 'r3');
  t.until((v) => v.phase === 'end'); t.snap('end');
};
