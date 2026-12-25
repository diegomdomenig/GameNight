// How to play The Cat Decides. Words, pictures and example rounds; see tools/video/GUIDE.md
export default {
  theme: { font: 'Rockwell,"American Typewriter",Georgia,serif' },
  backdrop: (s) => s.A.background(),
  avatar: (seat, s) => s.A.figure({ seat, view: 'front', mood: 'happy' }),
  chapters: [
    { title: 'The aim', beats: [
      { say: 'This is The Cat Decides. Four people, and one very proud cat.', show(s) { s.cover(); } },
      { say: 'You all want the same thing: the cat on your lap.', show(s) { s.clear(); s.put('lap', s.A.figure({ seat: 0, view: 'front', mood: 'happy', lap: true, color: '#ff5a4f' }), { x: 960, y: 500, w: 720, from: 'up' }); } },
      { say: 'Get it there more often than anybody else, and you win.' },
    ] },
    { card: 1300, title: 'One round', beats: [
      { say: 'Everybody holds the numbers one to seven.', show(s) { s.table('r1-pick'); s.phone(0, 'r1-pick'); } },
      { say: 'In secret, you each play one. {tap} Ana plays the four. Once it is played, it stays played.', hold: 6200,
        on: { async tap(s) { await s.tap(0, '[aria-label="Number 4"]'); await s.wait(500); await s.tap(0, '.play'); s.phone(0, 'r1-down0'); s.table('r1-down0'); await s.wait(900); s.table('r1-down1'); await s.wait(400); s.table('r1-down2'); } } },
      { say: 'When all four are down, the numbers flip.', hold: 3200, show(s) { s.hide(0); s.table('r1-flip'); } },
      { say: 'The highest one calls the cat. That is Dov’s six.', hold: 3000, show(s) { s.table('r1-call'); } },
      { say: 'So the cat comes one step closer to Dov, and further from Ben.', hold: 3400, show(s) { s.table('r1-move'); } },
    ] },
    { card: 1300, title: 'What if two play the same?', kicker: 'Next round', beats: [
      { say: 'This time, Ana and Ben both play a seven.', hold: 3400, async show(s) { s.table('r2-down2'); await s.wait(500); s.table('r2-flip'); } },
      { say: 'Equal numbers cancel out! The cat ignores them both.', hold: 3000, show(s) { s.table('r2-cancel'); } },
      { say: 'Now the highest number left is Dov’s five.', hold: 2800, show(s) { s.table('r2-call'); } },
      { say: 'That is the second step. The cat jumps onto Dov’s lap: one point!', hold: 4600, show(s) { s.table('r2-lap'); } },
      { say: 'Then it goes back to the middle, and you play on.', hold: 3000, show(s) { s.table('r3-pick'); } },
    ] },
    { card: 1300, title: 'Three hands', beats: [
      { say: 'A number you have played is gone.', show(s) { s.table('r3-pick'); s.phone(0, 'r3-pick'); s.ring(0, '.tile.spent', null, { n: 0 }); s.ring(0, '.tile.spent', null, { n: 1 }); } },
      { say: 'And everybody can see what you have left.', async show(s) { s.hide(0); await s.wait(500); s.ring('table', '.i0 .left'); s.look('table', { x: 300, y: 740, w: 420, h: 150 }, { zoom: 1.7 }); } },
      { say: 'All seven used? That is one hand. Then everybody gets them all back.', hold: 3400, show(s) { s.look('table'); s.table('h2-deal'); } },
      { say: 'After three hands, the most laps wins.', show(s) { s.table('end'); } },
      { say: 'Cleo and Dov are level here. {last} But the cat sat on Cleo last, so Cleo wins.', show(s) { s.ring('table', '.i2 .plate'); s.ring('table', '.i3 .plate'); }, on: { last(s) { s.ring('table', '.f2'); } } },
      { say: 'Now sit down, and call the cat.', hold: 2600, show(s) { s.hide(); s.put('cat', s.A.cat({ pose: 'curl' }), { x: 960, y: 520, w: 640, from: 'up' }); s.sound('end'); } },
    ] },
  ],
};
