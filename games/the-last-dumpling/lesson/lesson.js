// How to play The Last Dumpling. Words, pictures and example rounds; see tools/video/GUIDE.md
const seats = [0, 1, 2, 3], X = [330, 750, 1170, 1590], COLORS = ['#ff5a4f', '#3fa9ff', '#ffc928', '#46c96b'];
export default {
  theme: { font: "Rockwell,'Gill Sans',Georgia,serif" },
  backdrop: (s) => s.A.tableBackground(),
  chapters: [
    { title: 'The aim', beats: [
      { say: 'This is The Last Dumpling. Eat more dumplings than anybody else.', show(s) { s.cover(); } },
      { say: 'But if there are too few, the greediest gets nothing.', show(s) { s.clear(); s.put('hand', s.A.hand({ variant: 3, state: 'show', count: 5, color: COLORS[3] }), { x: 660, y: 510, w: 420, from: 'up' }); s.put('bowl', s.A.bowl({ count: 0, color: COLORS[3], variant: 3 }), { x: 1260, y: 540, w: 560, from: 'pop' }); } },
    ] },
    { card: 1350, title: 'One round', beats: [
      { say: 'Ana is the cook, and peeks under the lid. {nine} Nine dumplings. Only Ana knows.', show(s) { s.table('r1-peek'); s.phone(0, 'r1-peek'); }, on: { nine(s) { s.ring(0, '.truth'); } } },
      { say: 'Now Ana tells the others a number. It may be a lie.', async show(s) { await s.wait(900); await s.tap(0, '.num[aria-label="12"]'); } },
      { by: 'Ana', say: 'There are twelve!', hold: 3800, async show(s) { await s.tap(0, '.go'); await s.wait(850); s.table('r1-grab'); s.phone(0, 'r1-grab'); } },
      { say: 'Talk about it. Then everybody secretly grabs, from one to five. The cook too.', hold: 6500, async show(s) { s.hide(); seats.forEach((i) => s.phone(i, 'r1-grab')); await s.wait(2600); for (const [i, n] of [[0, 2], [1, 3], [2, 3]]) await s.tap(i, `[aria-label="Grab ${n}"]`, { travel: 380, after: 100 }); } },
      { by: 'Dov', say: 'Twelve? Then I take four.', hold: 3000, async show(s) { await s.wait(900); await s.tap(3, '[aria-label="Grab 4"]'); } },
      { say: 'Hands down! Together, they grabbed twelve.', hold: 3800, show(s) { s.hide(); s.table('r1-hands'); } },
      { say: 'The lid lifts.', hold: 4700, show(s) { s.table('r1-lid'); } },
      { say: 'Only nine. Too few! Dov grabbed the most, and gets nothing.', hold: 4200, show(s) { s.table('r1-eat'); } },
      { say: 'The others eat what they grabbed.' },
    ] },
    { card: 1350, title: 'And if there is enough?', beats: [
      { say: 'Next, Ben is the cook, and says twelve. Do you believe it?', show(s) { s.table('r2-grab'); } },
      { say: 'This time, they grab eleven.', hold: 3600, show(s) { s.table('r2-hands'); } },
      { say: 'And there really are twelve.', hold: 5600, show(s) { s.table('r2-lid'); } },
      { say: 'Enough for all! Everybody eats what they grabbed. Even Ben, who took four.', hold: 4600, show(s) { s.table('r2-eat'); } },
    ] },
    { card: 1350, title: 'Who wins?', beats: [
      { say: 'Everybody is the cook three times.', show(s) { s.people(); seats.forEach((i) => [0, 1, 2].forEach((k) => s.put(`hat${i}${k}`, s.A.cookHat(), { x: X[i] - 100 + 100 * k, y: 400, w: 95, from: 'drop' }))); } },
      { say: 'Then, whoever has eaten the most dumplings wins.', hold: 4200, show(s) { s.clear(); s.table('end'); } },
      { say: 'Enjoy your meal. And trust nobody!', hold: 3200, show(s) { s.clear(); s.hide(); s.put('dog', s.A.dog({ state: 'eat' }), { x: 960, y: 510, w: 820, from: 'up' }); s.sound('end'); } },
    ] },
  ],
};
