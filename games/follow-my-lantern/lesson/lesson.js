// How to play Follow My Lantern. Words, pictures and example round; see tools/video/GUIDE.md
const type = async (s, seat, word) => {
  for (let i = 1; i <= word.length; i++) {
    s.page(seat, (win, doc) => { const f = doc.querySelector('input'); f.value = word.slice(0, i); f.dispatchEvent(new win.Event('input', { bubbles: true })); });
    await s.wait(110);
  }
};
const pair = (s, id, team, x, from) => {
  s.put(id, (team ? s.A.hedgehog : s.A.moth)({ pose: 'point' }), { x, y: 400, w: 430, from });
  s.put(id + 'name', team ? 'Hedgehogs' : 'Moths', { x, y: 690, from: 'up' });
  s.put(id + 'who', s.h('div.fml-pair', [team, team + 2].map((p) => s.h('span', s.token(s.players[p], 46), s.names[p]))), { x, y: 790, from: 'up' });
};
export default {
  theme: { font: '"American Typewriter",Rockwell,Georgia,serif' },
  backdrop: (s) => s.A.forest(),
  chapters: [
    { title: 'The aim', beats: [
      { say: 'This is Follow My Lantern. It is played in two teams of two.', show(s) { s.cover(); } },
      { say: 'Ana and Cleo are the Moths. {two} Ben and Dov are the Hedgehogs.', show(s) { s.clear(); pair(s, 'moth', 0, 560, 'left'); }, on: { two(s) { pair(s, 'hog', 1, 1360, 'right'); } } },
      { say: 'With one word, lead your partner to your three secret words.' },
    ] },
    { card: 1350, title: 'One round', beats: [
      { say: 'Ana’s phone secretly shows the three words of the Moths.', show(s) { s.table('r1-clue'); s.phone(0, 'r1-clue'); s.ring(0, '.own'); } },
      { say: 'And, below, the three words of the rivals. Stay away from those!', show(s) { s.look(0, '.not', { zoom: 1.5 }); s.ring(0, '.not'); } },
      { say: 'Ana writes one single word as a clue.', hold: 3600, async show(s) { s.look(0); await s.wait(600); await type(s, 0, 'breakfast'); await s.wait(350); await s.tap(0, '.go'); s.table('r1-ana'); s.phone(0, 'r1-ana'); } },
      { say: 'Ben writes one for the Hedgehogs. Then both clues appear.', async show(s) { s.hide(0); await s.wait(1900); s.table('r1-guess'); } },
      { say: 'Now Cleo picks three words that fit the clue.', show(s) { s.phone(2, 'r1-guess'); s.ring(2, '.clue'); } },
      { by: 'Cleo', say: 'Breakfast? Toast, egg, and honey!', hold: 5200, async show(s) { await s.wait(900); await s.tap(2, 'text=toast'); await s.tap(2, 'text=egg'); await s.tap(2, 'text=honey'); await s.wait(300); await s.tap(2, '.go'); s.phone(2, 'r1-cleo'); s.table('r1-cleo'); } },
      { say: 'Toast and egg are Moth words. A point each!', lead: 1300, hold: 4800, show(s) { s.hide(2); s.table('r1-moths'); } },
      { say: 'But honey is a rival word. That point goes to the Hedgehogs!', hold: 4000 },
    ] },
    { card: 1350, title: 'Rival, or nobody’s?', beats: [
      { say: 'Dov picked three words for the clue summer.', show(s) { s.table('r1-moths'); s.ring('table', '.t1 .banner'); } },
      { say: 'Sunflower and hammock are right.', lead: 1300, hold: 4700, show(s) { s.table('r1-hedgehogs'); } },
      { say: 'But tent belongs to nobody. It is worth nothing.', hold: 3400, show(s) { s.ring('table', '.spot', { n: 2 }); } },
      { say: 'Two points for the Moths, three for the Hedgehogs. Thanks to the honey!', hold: 5400, show(s) { s.table('r1-score'); } },
      { say: 'And while Cleo was picking, Ana had to keep a straight face. No hints!', show(s) { s.hide(); s.phone(0, 'r1-guess'); s.phone(2, 'r1-guess'); s.ring(0, 'h1'); } },
    ] },
    { card: 1350, title: 'Who wins?', beats: [
      { say: 'In every round there are twelve new words, and partners swap jobs. {cleo} Now Cleo writes, and Ana picks.', show(s) { s.table('r2-clue'); }, on: { cleo(s) { s.ring('table', '.t0 .plate'); } } },
      { say: 'After eight rounds, the team with the most points wins.', hold: 4200, show(s) { s.table('end'); } },
      { say: 'Follow the light. And mind the honey!', hold: 3200, show(s) { s.hide(); s.put('moth', s.A.moth({ pose: 'happy' }), { x: 640, y: 500, w: 560, from: 'left' }); s.put('hog', s.A.hedgehog({ pose: 'happy' }), { x: 1280, y: 500, w: 560, from: 'right' }); s.sound('end'); } },
    ] },
  ],
};
