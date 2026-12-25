// How to play Nothing Here But Sand! Words, pictures and example rounds; see tools/video/GUIDE.md
const CRAB = 0, PARSON = 3, LOST = 7, COOK = 10, SKULLS = [2, 3, 5, 6, 7, 10]; // spots
const cap = (s, id, seat, x, y, w, o = {}, at = {}) => s.put(id, s.A.captain(s.players[seat], o), { x, y, w, from: 'up', ...at });
const plate = (n) => ['.l-plates .plate', { n }];
const near = (s, n, o = {}) => s.look('table', plate(n)[0], { n, zoom: 1.9, ...o });
const spotRing = (s, n, label, o = {}) => s.ring('table', plate(n)[0], label, { n, pad: 4, ...o });
const speech = (s, id, text, at) => s.put(id, s.h('div.ns-say', text), { from: 'pop', z: 3, ...at });
// Only these spots stay bright on the shared map; null brings all of them back
const bright = (s, list) => s.page('table', (win, doc) => doc.querySelectorAll('.l-plates .plate').forEach((e, i) => { e.style.transition = 'opacity .4s'; e.style.opacity = !list || list.includes(i) ? 1 : 0.16; }));
const step = (s, i, pic, word, small) => s.put('step' + i, s.h('div.ns-step', pic, s.h('span', word, s.h('small', small))), { x: 400, y: 250 + i * 190, from: 'left' });
const letter = (s, id, from, to, spot, clue, stamp, x) => s.put(id, s.A.openLetter({ from: s.players[from], to: s.players[to], spot, clue, stamp }), { x, y: 480, w: 520 });
const find = (s, id, pic, word, x) => s.put(id, s.h('div.ns-find', pic, s.h('b', word)), { x, y: 480 });

export default {
  theme: { font: "Superclarendon,'Cooper Black',Rockwell,Georgia,serif", accent: '#F6B92F' },
  backdrop: (s) => { const e = s.svg('', '0 0 1440 848'); e.append(s.A.mapScene({ seed: 4, day: 1 })); return e; },
  avatar: (seat, s) => s.A.captain(s.players[seat], { pose: ['point', 'shrug', 'stand', 'cross'][seat], mood: ['happy', 'calm', 'calm', 'sly'][seat] }),
  chapters: [
    { title: 'The aim', beats: [
      { say: 'This is Nothing Here But Sand.', show(s) { s.cover(); } },
      { say: 'You are four captains on an island. A chest of gold is buried there.', show(s) { s.clear(); [0, 1, 2, 3].forEach((i) => cap(s, 'c' + i, i, [330, 640, 1280, 1590][i], 520, 270)); s.put('chest', s.A.chest({ state: 'buried' }), { x: 960, y: 650, w: 330 }); } },
      { say: 'It is too heavy for one. {two} You need a partner to lift it.', show(s) { s.clear(); cap(s, 'a', 0, 690, 520, 300, { pose: 'shrug' }); s.put('chest', s.A.chest({ state: 'closed' }), { x: 960, y: 620, w: 360, from: 'fade' }); },
        on: { two(s) { s.drop('a', true); s.drop('chest', true); cap(s, 'a', 0, 690, 520, 300, { pose: 'cheer', mood: 'happy' }, { from: 'fade' }); cap(s, 'b', 2, 1240, 520, 300, { pose: 'cheer', mood: 'happy' }, { from: 'right' }); s.put('chest', s.A.chest({ state: 'open' }), { x: 960, y: 600, w: 400, from: 'fade' }); s.sound('good'); } } },
      { say: 'So find it, fool the others, and share it with just one.', show(s) { cap(s, 'x', 1, 270, 560, 230, { pose: 'shrug' }, { from: 'left' }); cap(s, 'y', 3, 1660, 560, 230, { pose: 'shrug' }, { from: 'right' }); speech(s, 'q1', '?', { x: 270, y: 330 }); speech(s, 'q2', '?', { x: 1660, y: 330 }); } },
      { say: 'After three islands, the most gold wins.', show(s) { s.clear(); [1, 2, 3].forEach((n) => { const m = s.svg('', '0 0 1440 760'); m.append(s.A.mapScene({ seed: n })); s.put('i' + n, s.h('div.ns-isle', m, s.h('b', String(n))), { x: 420 + (n - 1) * 540, y: 230 }); }); s.put('pile', s.A.goldPile({ amount: 30 }), { x: 640, y: 790, w: 420 }); cap(s, 'w', 3, 1130, 720, 330, { pose: 'cheer', mood: 'happy', bare: true }); s.put('hat', s.A.admiralHat(), { x: 1130, y: 510, w: 330, from: 'drop' }); } },
    ] },
    { title: 'Your secret clue', card: 1400, beats: [
      { say: 'The Mac shows the island: twelve spots, {zoom} and what you find there.', show(s) { s.table('d1-write'); }, on: { zoom(s) { near(s, LOST, { zoom: 2.2 }); spotRing(s, LOST); } } },
      { say: 'Your phone is secret. It holds one true clue about the chest.', show(s) { s.look('table'); s.phone(0, 'island'); s.ring(0, '.bigclue', { spot: true }); } },
      { say: 'Ana’s clue says: there is a skull. {six} Six spots have one, so the chest is at one of those.', show(s) { s.ring(0, '.bigclue'); }, on: { async six(s) { bright(s, SKULLS); s.phone(0, 'd1-write'); await s.wait(500); await s.tap(0, '.tabs button', { n: 1 }); } } },
      { say: 'The others hold different clues. {a} All four clues together leave only one spot.', show(s) { s.clear(); s.hide(); const left = [7]; for (let i = 0; i < 12; i++) s.put('m' + i, s.A.landmark(i + 1), { x: 335 + (i % 6) * 250, y: 230 + Math.floor(i / 6) * 220, w: 190 }); [0, 1, 2, 3].forEach((i) => s.put('k' + i, s.h('div.ns-card', s.A.cardBack({ size: 130 }), s.A.badge(s.players[i], { size: 62 })), { x: 510 + i * 300, y: 770, w: 150, from: 'up' })); },
        on: { async a(s) { const go = [[0, 5, 8], [2, 10, 6], [1, 11, 3], [4, 7]]; for (let i = 0; i < 4; i++) { s.move('k' + i, { y: 735, scale: 1.15, ms: 250 }); go[i].forEach((n) => s.move('m' + n, { opacity: 0.13, scale: 0.8, ms: 350 })); s.sound('pop'); await s.wait(620); } s.move('m9', { scale: 1.45 }); s.sound('good'); } } },
    ] },
    { title: 'Day one: write, talk, dig', card: 1400, beats: [
      { say: 'You have three days. Each day, send one secret message in a bottle. {who} Pick one captain, {spot} and a spot to dig together.', show(s) { s.phone(0, 'd1-write'); s.put('days', s.A.daySign({ day: 1 }), { x: 1460, y: 300, w: 560, from: 'drop' }); }, on: { async who(s) { await s.tap(0, '.mate', { n: 0 }); step(s, 0, s.A.bust(s.players[1]), 'Ben', 'the captain'); }, async spot(s) { await s.wait(500); await s.tap(0, '.spot', { n: LOST }); step(s, 1, s.A.landmark(LOST + 1), 'Lost Trousers', 'the spot to dig'); await s.wait(250); await s.tap(0, '.foot .plank'); s.phone(0, 'd1-ana-cards'); } } },
      { say: 'Then add a clue: {t} your true one, {f} or a made-up one, called a forgery.', show(s) { s.drop('days'); }, on: { t(s) { s.ring(0, '.card', { n: 0, pad: 3 }); s.put('w1', 'Your true clue', { x: 1360, y: 432, from: 'fade' }); }, f(s) { s.ring(0, '.card', { n: 1, pad: 3 }); s.ring(0, '.card', { n: 2, pad: 3 }); s.put('w2', 'Forgeries', { x: 1360, y: 538, from: 'fade' }); } } },
      { say: 'Ana is honest, and sends Ben the true clue.', hold: 3400, async show(s) { s.drop('w1'); s.drop('w2'); await s.tap(0, '.card', { n: 0 }); step(s, 2, s.A.clueIcon('skull'), 'There is a skull', 'the clue'); await s.tap(0, '.foot .plank'); s.phone(0, 'd1-ana-sealed'); letter(s, 'mail', 0, 1, LOST, 'skull', 'genuine', 1500); } },
      { say: 'Dov is not. Dov sends Ana a forgery!', hold: 4200, async show(s) { s.clear(); s.hide(0); s.phone(3, 'd1-dov-cards'); await s.wait(500); await s.tap(3, 'text=It is south of the river.'); await s.wait(200); await s.tap(3, '.foot .plank'); letter(s, 'mail', 3, 0, COOK, 'south', 'forged', 1500); s.sound('bad'); } },
      { say: 'Everyone sees who wrote to whom, but not what.', hold: 3900, async show(s) { s.clear(); s.hide(3); s.table('d1-dov-cards'); await s.wait(100); s.table('d1-delivery'); } },
      { say: 'Then the parrot speaks, and it never lies. At least one clue today is forged!', hold: 4600, show(s) { s.table('d1-parrot'); } },
      { say: 'Now talk! Promise, accuse, lie. Just never show your phone.', show(s) { s.hide(); s.people(); } },
      { by: 'Ana', say: 'Ben, dig with me at Lost Trousers! There is a skull. I swear.', show(s) { s.put('pl', s.A.spotPlate(LOST, { features: ['palm', 'skull', 'cannon'] }), { x: 1330, y: 260, w: 370 }); } },
      { by: 'Dov', say: 'No, Ana! Cook’s Mistake. It’s south of the river!', show(s) { s.put('pl', s.A.spotPlate(COOK, { features: ['palm', 'skull', 'campfire', 'cannon'] }), { x: 590, y: 260, w: 370 }); } },
      { say: 'Then everyone secretly picks a spot to dig. Any spot, whatever you promised!', hold: 4700, async show(s) { s.clear(); [0, 1, 2, 3].forEach((i) => s.phone(i, 'd1-dig')); await s.wait(700); for (const [i, n] of [[0, LOST], [1, LOST], [2, PARSON], [3, CRAB]]) await s.tap(i, '.spot', { n, travel: 420, after: 40 }); } },
      { say: 'Ana and Ben dig at the same spot. Nothing! And everyone can see that.', lead: 900, hold: 5200, async show(s) { s.hide(); s.table('d1-march'); await s.wait(100); near(s, LOST, { zoom: 1.4 }); s.table('d1-dug'); } },
    ] },
    { title: 'What if you dig alone?', card: 1500, beats: [
      { say: 'Cleo and Dov each dug alone. {ph} Only their own phones know what they found.', show(s) { s.table('d1-peek'); spotRing(s, PARSON, 'Cleo'); spotRing(s, CRAB, 'Dov'); }, on: { ph(s) { s.clear(); s.hide('table'); s.phone(2, 'd1-peek'); s.phone(3, 'd1-peek'); } } },
      { say: 'Dov has only sand. {cleo} But Cleo has found the chest!', hold: 5200, async show(s) { await s.tap(3, '.hold', { hold: 1100, travel: 400 }); }, on: { async cleo(s) { find(s, 'sand', s.A.hole(), 'Only sand', 1660); await s.wait(650); s.tap(2, '.hold', { hold: 2600, travel: 400 }); await s.wait(700); find(s, 'gold', s.A.chest({ state: 'open' }), 'The chest!', 265); s.sound('good'); } } },
      { say: 'But one captain cannot lift it. So both must tell the table something. True, or not.', show(s) { s.clear(); s.hide(3); s.table('d1-cleo-asked'); s.phone(2, 'd1-cleo-asked'); s.ring(2, '.speak button', { n: 0, pad: 3 }); s.ring(2, '.speak button', { n: 1, pad: 3 }); } },
      { by: 'Cleo', say: 'Nothing here but sand!', hold: 2600, async show(s) { s.table('d1-cleo-says-sand'); s.phone(2, 'd1-cleo-says-sand'); } },
      { by: 'Dov', say: 'Nothing here but sand!', hold: 2600, show(s) { s.hide(2); s.table('d1-dov-says-sand'); } },
      { say: 'One of them is lying.', hold: 2700, show(s) { s.hide(); [2, 3].forEach((i, k) => { const x = [560, 1360][k]; cap(s, 'c' + i, i, x - 130, 560, 300, { mood: 'calm' }, { from: 'fade' }); speech(s, 's' + i, 'Nothing here but sand!', { x, y: 210 }); s.put('t' + i, k ? s.A.hole() : s.A.chest({ state: 'open' }), { x: x + 190, y: 680, w: 270 }); }); } },
    ] },
    { title: 'Day two: whom do you trust?', card: 1400, beats: [
      { say: 'Next day, Cleo needs a partner. So Cleo writes Ana the truth.', hold: 5600, async show(s) { const q = { travel: 330, after: 60 }; s.phone(2, 'd2-write'); await s.wait(700); await s.tap(2, '.mate', { n: 0, ...q }); await s.tap(2, '.spot', { n: PARSON, ...q }); await s.tap(2, '.foot .plank', q); s.phone(2, 'd2-cleo-cards'); await s.wait(250); await s.tap(2, '.card', { n: 0, ...q }); await s.tap(2, '.foot .plank', q); s.phone(2, 'd2-cleo-sealed'); letter(s, 'mail', 2, 0, PARSON, 'north', null, 1500); } },
      { say: 'Cleo says north of the river. {south} But yesterday, Dov said south. Who is lying?', show(s) { s.hide(); s.clear(); s.phone(0, 'd2-parrot'); letter(s, 'n', 2, 0, PARSON, 'north', null, 1500); }, on: { south(s) { letter(s, 's', 3, 0, COOK, 'south', null, 420); } } },
      { say: 'The parrot helps: every clue today is genuine. So Cleo’s is true!', hold: 4600, async show(s) { s.clear(); s.hide(0); s.table('d2-delivery'); await s.wait(100); s.table('d2-parrot'); } },
      { say: 'Ana puts Cleo’s clue on the map. {map} That leaves three spots. One is Parson’s Toe. {sand} But there, Cleo said: only sand!', async show(s) { s.table('d2-talk'); s.phone(0, 'd2-talk'); await s.wait(500); await s.tap(0, '.switch', { n: 0 }); s.phone(0, 'd2-ana-map-north'); }, on: { async map(s) { bright(s, [2, 3, 5]); spotRing(s, PARSON); await s.tap(0, '.tabs button', { n: 1 }); }, sand(s) { near(s, PARSON, { zoom: 2.2 }); s.sound('bad'); } } },
      { say: 'Ana guesses that was a lie, and digs there with Cleo. Up comes the chest!', lead: 1500, hold: 5900, gap: 100, async show(s) { s.clear(); s.hide(); s.table('d2-march', { fresh: true }); s.look('table'); await s.wait(100); spotRing(s, PARSON); s.table('d2-raised'); await s.wait(2300); s.clear(); } },
      { say: 'Six gold each. {plus} Cleo found it alone first, and gets two extra. That makes eight.', show(s) { s.look('table', { x: 60, y: 300, w: 900, h: 400 }, { zoom: 1.45 }); }, on: { plus(s) { s.ring('table', '.gains .row', { n: 1, pad: 16 }); } } },
      { say: 'Then every secret comes out. {lie} Every forgery, and every lie.', hold: 4500, show(s) { s.look('table'); s.table('inquest-bottles-d1'); }, on: { lie(s) { s.table('inquest-cleo-lied'); } } },
    ] },
    { title: 'What if too many come, or too few?', kicker: 'Example', card: 1500, beats: [
      { say: 'Same day again, but Ana cannot keep quiet.', show(s) { s.people(); } },
      { by: 'Ana', say: 'Psst, Ben! Come to Parson’s Toe!' },
      { say: 'This time, three captains dig there.', lead: 900, hold: 5200, async show(s) { s.clear(); s.table('three-march'); await s.wait(100); s.table('three-raised'); } },
      { say: 'But three only get half: three gold each. {five} Cleo gets five, not eight.', show(s) { s.look('table', { x: 60, y: 300, w: 900, h: 400 }, { zoom: 1.45 }); }, on: { five(s) { s.ring('table', '.gains .row', { n: 2, pad: 16 }); } } },
      { say: 'And if all four come? Then nobody is left to guard the ship!', lead: 700, hold: 5400, gap: 200, async show(s) { s.look('table'); s.table('four-march', { fresh: true }); await s.wait(100); s.table('four-monkeys'); } },
      { say: 'Monkeys steal the gold, and everyone gets nothing!', hold: 4300, show(s) { s.table('four-chest'); } },
      { say: 'And if Cleo tells nobody? {tide} After day three, the tide takes the chest. No gold for anyone!', hold: 6400, async show(s) { s.table('tide-d3-march', { fresh: true }); await s.wait(100); near(s, PARSON, { zoom: 1.6 }); }, on: { async tide(s) { s.look('table'); s.table('tide-d3-dug'); await s.wait(100); s.table('tide-chest-gone'); } } },
    ] },
    { title: 'How it ends', card: 1400, beats: [
      { say: 'Then you sail on. Each island pays more: {a} six gold each, {b} then nine, {c} then twelve.', show(s) { s.put('chest', s.A.chest({ state: 'open' }), { x: 960, y: 700, w: 420 }); }, on: Object.fromEntries(['a', 'b', 'c'].map((k, i) => [k, (s) => { s.put('i' + i, s.A.islandSign({ island: i + 1, value: [6, 9, 12][i], finder: [2, 3, 6][i] }), { x: 380 + i * 580, y: 300, w: 530, from: 'drop' }); s.sound('pop'); }])) },
      { say: 'Dov had nothing after the first island, {win} and still won with thirty!', hold: 5000, show(s) { s.clear(); s.table('scores'); }, on: { win(s) { s.table('crowned'); } } },
    ] },
    { title: 'Remember three things', card: 1400, beats: [
      { say: 'One: your own clue is true. A clue in a bottle may be a lie.', show(s) { s.list('Remember three things', ['Your own clue is true. A clue in a bottle may be a lie.']); s.sound('pop'); } },
      { say: 'Two: two at the chest is best. Three get half. Four get nothing.', show(s) { s.list('Remember three things', ['', 'Two at the chest is best. Three get half. Four get nothing.']); s.sound('pop'); } },
      { say: 'Three: if you find it, tell one captain. And the others?', show(s) { s.list('Remember three things', ['', '', 'If you find it, tell one captain. And the others?']); s.sound('pop'); } },
      { by: 'Cleo', say: 'Nothing here but sand!', show(s) { s.clear(); s.people({ seats: [2] }); s.put('chest', s.A.chest({ state: 'open' }), { x: 1330, y: 770, w: 330 }); } },
      { say: 'Fair winds, captains!', hold: 3000, show(s) { s.clear(); s.put('logo', s.A.titleLogo(), { x: 960, y: 300, w: 900 }); [0, 1, 2, 3].forEach((i) => cap(s, 'c' + i, i, 420 + i * 360, 700, 250, { pose: 'cheer', mood: 'happy' })); s.sound('end'); } },
    ] },
  ],
};
