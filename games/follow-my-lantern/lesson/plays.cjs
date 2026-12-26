'use strict';
// The example round of the Follow My Lantern lesson
const WORDS = ['violin', 'toast', 'tent', 'honey', 'sunflower', 'robot', 'egg', 'shark', 'crown', 'spoon', 'ladder', 'hammock'];
const MOTHS = ['toast', 'egg', 'spoon'], HEDGEHOGS = ['honey', 'sunflower', 'hammock'];
const at = (list) => list.map((w) => WORDS.indexOf(w));
module.exports = (t) => {
  t.game(3);
  t.edit((s) => {
    // Put our twelve words on the table; the words they replace go back into the deck, so that nothing repeats
    const spare = s.words.filter((w) => !WORDS.includes(w)); let n = 0;
    s.deck = s.deck.map((w) => (WORDS.includes(w) ? spare[n++] : w));
    s.words = WORDS.slice();
    s.owners = WORDS.map((w) => (MOTHS.includes(w) ? 0 : HEDGEHOGS.includes(w) ? 1 : null));
  });
  t.snap('r1-clue');
  t.act(0, { type: 'clue', word: 'breakfast' }); t.snap('r1-ana');
  t.act(1, { type: 'clue', word: 'summer' }); t.snap('r1-guess');
  t.act(2, { type: 'pick', picks: at(['toast', 'egg', 'honey']) }); t.snap('r1-cleo');
  t.act(3, { type: 'pick', picks: at(['sunflower', 'hammock', 'tent']) }); t.snap('r1-moths');
  t.wait(); t.snap('r1-hedgehogs');
  t.wait(); t.snap('r1-score');
  t.wait(); t.snap('r2-clue');
  t.until((v) => v.phase === 'score' && v.round === 8); t.wait(); t.snap('end');
};
