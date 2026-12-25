// How to play Room for Two. Words, pictures and example rounds; see tools/video/GUIDE.md
const animal = (s, id, seat, state, at, flip) => s.put(id, s.A.animal(seat, { state, flip, color: s.players[seat].color }), { w: 300, ...at });
// Types on a real phone, letter by letter
const type = async (s, seat, text) => { for (let n = 1; n <= text.length; n++) { s.page(seat, (win, doc) => { const e = doc.querySelector('input[aria-label="Your answer"]'); e.value = text.slice(0, n); e.dispatchEvent(new win.Event('input', { bubbles: true })); }); await s.wait(210); } };
const steps = async (s, list, ms) => { for (const x of list) { s.table(x); await s.wait(ms); } };
const paper = (i) => ({ x: 5 + 222 * i, y: 706, w: 214, h: 134 }); // one open suitcase on the table, without its name
export default {
  theme: { font: "Futura,'Avenir Next',sans-serif" },
  backdrop: (s) => s.A.background(),
  avatar: (seat, s) => s.A.head(seat, { state: 'happy', color: s.players[seat].color }),
  chapters: [
    { title: 'The aim', beats: [
      { say: 'This is Room for Two.', hold: 2300, show(s) { s.cover(); } },
      { say: 'It is raining, and the ark only takes pairs.', show(s) { s.clear(); s.put('ark', s.A.ark({ colors: s.players.map((p) => p.color), tags: false }), { x: 1330, y: 460, w: 860, from: 'right' }); } },
      { say: 'So you want to think like exactly one other person.', hold: 4300, async show(s) { animal(s, 'a', 0, 'link', { x: 330, y: 600, from: 'left' }); await s.wait(700); animal(s, 'c', 2, 'link', { x: 600, y: 600, from: 'up' }, true); s.sound('good'); } },
    ] },
    { card: 1350, title: 'One question', beats: [
      { say: 'Everybody gets the same silly question.', hold: 3000, show(s) { s.table('r1-write'); } },
      { say: 'In secret, write a short answer on your phone. {pack} Once it is packed, it is final.', async show(s) { s.phone(0, 'r1-write'); await s.wait(1300); await type(s, 0, 'cat'); },
        on: { async pack(s) { await s.tap(0, 'text=Pack it'); s.phone(0, 'r1-sent0'); s.table('r1-sent0'); } } },
      { say: 'Then the suitcases open.', hold: 6000, async show(s) { s.hide(0); s.table('r1-sent3', { fresh: false }); await s.wait(1100); await steps(s, ['r1-open1', 'r1-open2', 'r1-open3', 'r1-open4'], 1150); } },
      { say: 'Ana and Cleo both wrote cat. Exactly two!', show(s) { s.ring('table', paper(0)); s.ring('table', paper(2)); } },
      { say: 'They board, and get one point each.', hold: 4300, async show(s) { s.table('r1-board', { fresh: false }); await s.wait(3000); s.table('r1-score'); } },
      { say: 'Ben and Dov are alone. They stay in the rain, with no points.', show(s) { s.ring('table', '.cloud.on', { n: 0 }); s.ring('table', '.cloud.on', { n: 1 }); } },
    ] },
    { card: 1350, title: 'What if three match?', kicker: 'Example', beats: [
      { say: 'This time, Ana, Ben and Cleo all write red wine.', hold: 5200, async show(s) { s.table('r2-sent3'); await s.wait(700); await steps(s, ['r2-open1', 'r2-open2', 'r2-open3', 'r2-open4'], 950); } },
      { say: 'Three is too heavy! Nobody boards, and nobody scores.', hold: 5600, show(s) { s.table('r2-board', { fresh: false }); } },
    ] },
    { card: 1350, title: 'Same thing?', kicker: 'Example', beats: [
      { say: 'Ben wrote toilet paper. {loo} Cleo wrote loo roll.', show(s) { s.table('r3-same'); s.ring('table', paper(1)); }, on: { loo(s) { s.ring('table', paper(2)); } } },
      { say: 'If two answers mean the same, tap both on your phone. Then everybody votes.', hold: 5600, async show(s) { s.phone(2, 'r3-same'); await s.wait(1500); await s.tap(2, 'text=toilet paper'); await s.wait(500); await s.tap(2, 'text=loo roll'); s.phone(2, 'r3-vote'); s.table('r3-vote'); } },
      { say: 'With at least three yes votes out of four, they count as the same.', hold: 4700, async show(s) { s.hide(2); await steps(s, ['r3-vote1', 'r3-vote3', 'r3-verdict'], 850); } },
      { say: 'So Ben and Cleo are a pair.', hold: 4000, show(s) { s.table('r3-board', { fresh: false }); } },
    ] },
    { card: 1350, title: 'Who wins?', beats: [
      { say: 'After twelve questions, the most points wins.', hold: 3600, show(s) { s.table('end'); } },
      { say: 'So don’t be too clever, and don’t be too obvious. All aboard!', hold: 4600, show(s) { s.hide(); animal(s, 'a', 1, 'link', { x: 815, y: 500, w: 400, from: 'left' }); animal(s, 'c', 3, 'link', { x: 1105, y: 500, w: 400, from: 'right' }, true); s.sound('end'); } },
    ] },
  ],
};
