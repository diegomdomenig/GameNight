'use strict';
// The example game of the lesson: one whole game, every flame earned by the rules.
// Fire: 5, Horse 3 right = 6, Elephant 3 right = 7, Mushroom 1 right = 6, Bridge 2 right = 6,
//       Candle 1 right = 5, Carrot 1 right = 4, Lighthouse 2 right = 4, Snail (last, double) 3 right = 6.
const { doodle } = require('../game.js')._test;
const ANA = 0, BEN = 1, CLEO = 2, DOV = 3, SEATS = [ANA, BEN, CLEO, DOV];

// ---- pictures: numbers on a 100 by 100 grid, put on the carving pad
const pad = (xy) => xy.map((n) => Math.round((n * 7.6 + 120) * 10) / 10);
const line = (...xy) => pad(xy);
const arc = (cx, cy, rx, ry, from, to) => { const xy = []; for (let i = 0; i <= 36; i++) { const a = ((from + ((to - from) * i) / 36) * Math.PI) / 180; xy.push(cx + rx * Math.cos(a), cy + ry * Math.sin(a)); } return pad(xy); };
function curve(...v) { // a smooth line through the given points
  const n = v.length / 2, xy = [], P = (i) => { const k = Math.max(0, Math.min(n - 1, i)); return [v[2 * k], v[2 * k + 1]]; };
  for (let i = 0; i < n - 1; i++) for (let k = 0; k < 8; k++) {
    const t = k / 8, [a, b, c, d] = [P(i - 1), P(i), P(i + 1), P(i + 2)];
    for (const j of [0, 1]) xy.push(0.5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t * t + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t * t * t));
  }
  return pad([...xy, ...P(n - 1)]);
}
const TRUNK = 3;
const ELEPHANT = [
  curve(60, 22, 42, 13, 20, 20, 9, 42, 10, 60),                          // back
  line(10, 60, 10, 94, 24, 94, 24, 70, 46, 70, 46, 94, 60, 94, 60, 56),  // legs and belly
  arc(72, 34, 16, 17, 270, 630),                                         // head
  curve(87, 42, 93, 56, 94, 74, 89, 90, 78, 96, 72, 88, 78, 82),         // trunk, curled at the end
  line(77, 30, 79, 30),                                                  // eye
];
const MUSHROOM = [arc(50, 45, 44, 36, 180, 360), line(6, 45, 94, 45), line(44, 45, 42, 95), line(56, 45, 58, 95), line(42, 95, 58, 95)];

// ---- what is dealt: three word families per winter, and four disasters (two that take away, one that moves, one meddler)
const WINTERS = [
  { words: ['Dog', 'Umbrella', 'Teapot', 'Horse', 'Elephant', 'Table', 'Lamp', 'Swan', 'Bridge', 'Mushroom', 'Watering can', 'Tree'],
    secrets: ['Horse', 'Elephant', 'Bridge', 'Mushroom'], deck: ['flood', 'frost', 'descendant', 'landslide'] },
  { words: ['Igloo', 'Candle', 'Pencil', 'Snail', 'Rocket', 'Carrot', 'Helmet', 'Bottle', 'Feather', 'Tortoise', 'Lighthouse', 'Ice cream'],
    secrets: ['Candle', 'Carrot', 'Snail', 'Lighthouse'], deck: ['rockfall', 'shepherd', 'earthquake', 'sandstorm'] },
];

module.exports = (t) => {
  const phase = () => t.table().phase;
  const carve = (seat, chapter, strokes) => t.act(seat, { type: 'finishCarving', chapter, revision: 50, strokes });
  const beg = () => { while (phase() === 'plead') t.act(t.table().plead.speaker, { type: 'begged' }); };
  const choose = (seat, stone, cloak = null) => t.act(seat, { type: 'choose', stone, cloak });
  const guess = (seat, word) => t.act(seat, { type: 'firstGuess', word });
  const answer = (seat, word) => t.act(seat, { type: 'finalVote', word });
  // Every step of a reveal gets its own snap: name-hush, name-undo-<disaster>, name-word, name-vote-1 to 3, name-fire
  const reveal = (name) => {
    let votes = 0;
    while (phase() === 'reveal') {
      const r = t.table().open.reveal;
      t.snap(`${name}-${r.step === 'rewind' ? 'undo-' + r.undoing.id : r.step === 'vote' ? 'vote-' + ++votes : r.step}`);
      t.wait();
    }
    t.snap(`${name}-fire`);
  };
  // A stone that the video does not show: read by the rules, with the answers given
  const quietly = (seat, words) => {
    if (phase() === 'choose') SEATS.forEach((i) => choose(i, seat));
    while (phase() !== 'firstGuess') t.wait();
    Object.entries(words).forEach(([i, w]) => guess(+i, w));
    if (t.table().open.memory === 'thinking') t.act(seat, { type: 'memory', stroke: null });
    Object.entries(words).forEach(([i, w]) => answer(+i, w));
    while (phase() !== 'fire') t.wait();
  };
  const toVote = () => { while (phase() !== 'plead') t.wait(); beg(); };

  // ------------------------------------------------ winter 1
  t.game(7).edit((s) => { s.keeper = ANA; WINTERS.forEach((w, i) => Object.assign(s.chapters[i], w)); });
  t.snap('two-disasters-coming');
  t.wait().snap('blank-stones');                       // Ana's phone: hold to see the word Horse
  const horse = doodle('Horse');
  horse.forEach((_, i) => t.act(ANA, { type: 'saveStrokes', chapter: 1, revision: i + 1, strokes: horse.slice(0, i + 1) }).snap(`ana-line-${i + 1}`));
  carve(ANA, 1, horse); t.snap('ana-handed-in');
  carve(BEN, 1, ELEPHANT); carve(CLEO, 1, doodle('Bridge')); carve(DOV, 1, MUSHROOM);
  t.snap('twelve-words');

  // Stone 1: Ana's Horse, hit by the Flood
  t.wait().snap('flood-strikes');
  t.wait().snap('frost-is-next');                      // Ana's phone preview: now, and after the Frost
  t.wait().snap('ana-begs');
  t.act(ANA, { type: 'begged' }).act(BEN, { type: 'begged' }).act(CLEO, { type: 'begged' }).snap('dov-begs');
  t.act(DOV, { type: 'begged' }).snap('vote');
  choose(ANA, ANA); choose(BEN, ANA, CLEO); t.snap('ben-votes-with-cloak');   // the Cloak is told later in the video
  choose(DOV, ANA); choose(CLEO, CLEO); t.snap('ana-three-votes');
  t.wait().snap('horse-uncovered');
  t.wait().snap('horse-guess-alone');
  guess(BEN, 'Horse'); t.snap('horse-one-locked'); guess(DOV, 'Horse'); guess(CLEO, 'Dog'); t.snap('horse-guesses-appear');
  t.act(ANA, { type: 'memory', stroke: null }).snap('horse-talk');
  answer(BEN, 'Horse'); answer(DOV, 'Horse'); t.snap('horse-cleo-still-thinking'); answer(CLEO, 'Horse');
  reveal('horse');

  // Stone 2: Ben's Elephant. The Frost strikes; Ben's Cloak saves Cleo's stone. Then Ben uses the Memory
  t.wait().snap('frost-strikes-cloak-blocks');
  toVote(); choose(ANA, BEN); choose(BEN, BEN); choose(CLEO, BEN); choose(DOV, DOV); t.snap('ben-three-votes');
  t.wait().snap('elephant-uncovered');
  t.wait(); guess(ANA, 'Elephant'); guess(CLEO, 'Watering can'); guess(DOV, 'Teapot'); t.snap('elephant-three-guesses'); // Ben's phone: choose a lost line
  t.act(BEN, { type: 'memory', stroke: TRUNK }).snap('elephant-trunk-back');
  answer(ANA, 'Elephant'); answer(CLEO, 'Elephant'); answer(DOV, 'Elephant');
  reveal('elephant');

  // Stone 3: Dov's Mushroom, hit by Flood, Frost and Proud Descendant. The family splits its answers
  t.wait().snap('face-strikes');
  toVote(); choose(ANA, DOV); choose(BEN, DOV); choose(CLEO, CLEO); choose(DOV, DOV);
  t.wait().snap('mushroom-uncovered');
  t.wait(); guess(ANA, 'Umbrella'); guess(BEN, 'Umbrella'); guess(CLEO, 'Mushroom'); t.act(DOV, { type: 'memory', stroke: null }).snap('mushroom-or-umbrella');
  answer(ANA, 'Umbrella'); answer(BEN, 'Umbrella'); answer(CLEO, 'Mushroom');
  reveal('mushroom');

  // Stone 4: Cleo's Bridge, two right, the fire holds at 6
  t.wait(); quietly(CLEO, { [ANA]: 'Bridge', [BEN]: 'Bridge', [DOV]: 'Table' }); t.snap('first-winter-done');

  // ------------------------------------------------ winter 2
  t.wait().snap('second-winter');
  t.wait(); SEATS.forEach((i) => carve(i, 2, doodle(WINTERS[1].secrets[i]))); t.snap('second-twelve-words');
  toVote(); quietly(ANA, { [BEN]: 'Candle', [CLEO]: 'Bottle', [DOV]: 'Bottle' });      // 6 - 1 = 5
  toVote(); quietly(BEN, { [ANA]: 'Pencil', [CLEO]: 'Ice cream', [DOV]: 'Carrot' });   // 5 - 1 = 4
  toVote(); quietly(DOV, { [ANA]: 'Lighthouse', [BEN]: 'Lighthouse', [CLEO]: 'Rocket' }); // still 4

  // The last stone: Cleo's Snail, hit by all four, counts double
  t.wait().snap('last-stone-strike');
  t.wait().snap('snail-uncovered');
  t.wait(); guess(ANA, 'Snail'); guess(BEN, 'Tortoise'); guess(DOV, 'Snail'); t.act(CLEO, { type: 'memory', stroke: null }).snap('snail-talk');
  answer(ANA, 'Snail'); answer(BEN, 'Snail'); answer(DOV, 'Snail');
  reveal('snail');
  t.wait().snap('fire-still-burns');
  t.wait().snap('gallery-first-winter');
  t.wait().snap('gallery-second-winter');
  t.wait().snap('the-end');
};
