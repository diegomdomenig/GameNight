// How to play Ten Thousand Winters. Words, pictures and example rounds; see tools/video/GUIDE.md
let pose = {}; // how each of the four stands at the moment
const who = (s, i) => ({ ...s.players[i], seat: i });
// 'point<' points to the left
const person = (s, i, p) => s.A.ancestor(who(s, i), { pose: p.replace('<', ''), flip: p.endsWith('<') });
const cast = (s, poses, o) => { pose = poses; s.nobody(); s.people({ seats: Object.keys(poses).map(Number), ...o }); };
const states = (s, name) => s.snaps[name].table.open.reveal.states;
const HORSE = 'horse-undo-flood', ELEPHANT = 'elephant-undo-frost', MUSHROOM = 'mushroom-undo-descendant';
const slab = (s, seat, strokes) => s.A.slab({ variant: seat, strokes });
const stone = (s, id, seat, strokes, at) => s.put(id, s.h('div.tw-l-pic', slab(s, seat, strokes)), { x: 960, y: 500, w: 640, ...at });
// A stone on which a disaster strikes: the lines that go away fade under it
const struck = (s, id, seat, before, after, disaster, at) => s.put(id, s.h('div.tw-l-pic', slab(s, seat, after), s.h('div.fx.lost', slab(s, seat, before)), s.h('div.fx', { style: { '--fx': '2.5s' } }, s.A.disasterFx(disaster, { stone: seat }))), { x: 960, y: 500, w: 640, from: 'fade', ...at });
const covered = (s, i, hits, storm, cloaked) => s.h('div.tw-l-pic', s.h('div', { style: { position: 'relative' } }, s.A.coveredStone(who(s, i), { hits, cloaked }), storm && s.h('div.fx', { style: { '--fx': '3.2s' } }, s.A.disasterFx(storm, { stone: i }))), s.h('div.tw-l-name', s.token(s.players[i], 38), s.names[i]));
const tap = async (s, seat, list) => { for (const x of list) await s.tap(seat, x, { travel: 420, after: 90 }); };
const CROSS = '<path d="M14 14L86 86M86 14L14 86" stroke="#14100E" stroke-width="22" stroke-linecap="round"/><path d="M14 14L86 86M86 14L14 86" stroke="#E5442C" stroke-width="14" stroke-linecap="round"/>';
const TICK = '<path d="M12 54L40 82L88 20" fill="none" stroke="#14100E" stroke-width="24" stroke-linecap="round" stroke-linejoin="round"/><path d="M12 54L40 82L88 20" fill="none" stroke="#4CC36A" stroke-width="15" stroke-linecap="round" stroke-linejoin="round"/>';
// Something you may say, or may not
const said = (s, id, words, good, x) => s.put(id, s.h('div.tw-l-said', words, s.svg(good ? TICK : CROSS, '0 0 100 100')), { x, y: 260 });
// A gift: first only its picture, then, at its name, the words under it
const gift = (s, id, token, name, does, x) => s.put(id, s.h('div.tw-l-gift.wait.' + id, s.A[token]({ size: 300 }), s.h('b', name), does), { x, y: 480, w: 640 });
const named = (s, id) => { document.querySelector('.tw-l-gift.' + id).classList.remove('wait'); s.sound('pop'); };
const card = (s, i, head, big, cls) => s.put('card' + i, s.h('div.tw-l-card.' + cls, head, s.h('b', big), big === '0' ? 'no change' : big === '+1' || big === '−1' ? 'flame' : 'flames'), { x: 345 + i * 410, y: 500, w: 370 });
export default {
  theme: { font: "'Avenir Next','Helvetica Neue',sans-serif" },
  backdrop: (s) => { document.head.append(s.h('style', s.A.motionCSS.replaceAll('.game-ten', '.lesson-ten'))); return s.A.cave({ w: 1920, h: 1080, flames: 4, fireAt: [960, 1000], mouth: [960, 330] }); },
  avatar: (seat, s) => person(s, seat, pose[seat] || 'sit'),
  chapters: [
    { title: 'The aim', beats: [
      { say: 'You are a Stone Age family, with one precious fire.', show(s) { s.cover(); } },
      { say: 'You win together, or you freeze together.', show(s) { s.clear(); s.put('fire', s.A.fire({ flames: 5 }), { x: 960, y: 560, w: 520 }); [260, 580, 1340, 1660].forEach((x, i) => s.put('p' + i, person(s, i, i % 2 ? 'cheer' : 'sit'), { x, y: 610, w: 330, from: 'up' })); } },
      { say: 'Each of you carves a secret picture in stone. The others must read it.', show(s) { s.clear(); stone(s, 'horse', 0, states(s, HORSE)[0], { x: 520, w: 720, from: 'left' }); [1, 2, 3].forEach((i, k) => s.put('p' + i, person(s, i, 'think'), { x: 1130 + k * 270, y: 560, w: 290, from: 'up' })); } },
      { say: '{up} Read well, and the fire grows. {down} Read badly, and it shrinks.', on: {
        up(s) { [1, 2, 3].forEach((i) => s.drop('p' + i)); s.put('fire', s.A.fire({ flames: 6, state: 'leap' }), { x: 1400, y: 540, w: 640 }); s.sound('good'); },
        down(s) { s.put('fire', s.A.fire({ flames: 3, state: 'shrink' }), { x: 1400, y: 540, w: 640, from: 'fade' }); s.sound('bad'); } } },
      { say: 'But the weather ruins your pictures while they wait.', hold: 4300, async show(s) { s.drop('fire'); s.move('horse', { x: 960 }); await s.wait(700); s.drop('horse', true); struck(s, 'wet', 0, states(s, HORSE)[0], states(s, HORSE)[1], 'flood', { w: 720 }); } },
    ] },
    { title: 'The cave and your phone', beats: [
      { say: 'The Mac is your cave. {fire} You start with five flames.', show(s) { s.table('two-disasters-coming'); }, on: { fire(s) { s.ring('table', '[data-k=fire]'); } } },
      { say: 'And two disasters are coming. The Flood washes away the bottom of every stone. {frost} The Frost takes the top. {more} Two more stay a surprise.', show(s) { s.look('table', { x: 190, y: 300, w: 570, h: 360 }, { zoom: 1.7 }); s.ring('table', '[data-k=big0]'); }, on: { frost(s) { s.clear(); s.ring('table', '[data-k=big1]'); }, more(s) { s.clear(); s.look('table', { x: 930, y: 150, w: 500, h: 480 }, { zoom: 1.7 }); s.ring('table', { x: 958, y: 206, w: 446, h: 318 }, { pad: 4 }); } } },
      { say: 'Your phone is secret. Hold the button to see your word.', hold: 4600, async show(s) { s.look('table'); s.table('blank-stones'); s.phone(0, 'blank-stones'); await s.wait(1500); await s.tap(0, 'text=Hold to see my word', { hold: 3000 }); } },
      { say: 'Draw it, in seven lines at most. No letters, no numbers. Bad artists are welcome!', hold: 5400, async show(s) { for (let n = 1; n <= 7; n++) { s.phone(0, 'ana-line-' + n); await s.wait(620); } } },
      { say: 'But do finish. {empty} An empty stone costs two flames.', hold: 3700, on: { empty(s) { s.put('empty', s.h('div.tw-l-card.out.tw-l-small', 'Empty stone', s.h('b', '−2'), 'flames'), { x: 1185, y: 712, w: 400, over: true }); s.sound('bad'); } }, async show(s) { await s.wait(200); await tap(s, 0, ['text=Hand it in']); await s.wait(400); await tap(s, 0, ['text=Yes, it is art']); s.phone(0, 'ana-handed-in'); s.table('ana-handed-in'); } },
    ] },
    { title: 'One round', beats: [
      { say: 'Cloths hide the four stones. {words} Twelve words appear: four are on the stones, the rest are decoys.', hold: 5600, show(s) { s.table('twelve-words'); }, on: { async words(s) { await s.wait(1500); s.ring('table', { x: 948, y: 186, w: 474, h: 706 }, { pad: 4 }); } } },
      { say: 'Never say your own word. {no} Not even to rule it out.', show(s) { s.hide(); s.put('ana', person(s, 0, 'point'), { x: 520, y: 540, w: 460, from: 'up' }); s.put('talk', s.h('div.tw-l-talk', '“It’s not the horse.”'), { x: 1240, y: 420 }); }, on: { no(s) { s.put('no', s.svg(CROSS, '0 0 100 100'), { x: 1690, y: 510, w: 200, z: 3 }); s.sound('bad'); } } },
      { say: 'Then the Flood hits every hidden stone.', hold: 3500, show(s) { s.clear(); s.table('flood-strikes'); } },
      { say: 'Only Ana can see the damage. The horse has very short legs now.', show(s) { s.hide(); stone(s, 'was', 0, states(s, HORSE)[0], { x: 520, w: 660 }); s.put('l1', 'Before', { x: 520, y: 890 }); setTimeout(() => { stone(s, 'now', 0, states(s, HORSE)[1], { x: 1400, w: 660, from: 'right' }); s.put('l2', 'After the Flood', { x: 1400, y: 890 }); }, 1000); } },
      { say: 'Next comes the Frost. But first, you read one stone.', show(s) { s.clear(); [0, 1, 2, 3].forEach((i) => s.put('c' + i, covered(s, i, ['flood']), { x: 330 + i * 420, y: 480, w: 380 })); } },
      { say: 'That one is safe. {hit} The other three get hit again.', hold: 4200, show(s) { s.move('c0', { y: 430, scale: 1.08 }); s.put('safe', 'Safe!', { x: 330, y: 780 }); s.sound('good'); }, on: { hit(s) { [1, 2, 3].forEach((i) => s.put('c' + i, covered(s, i, ['flood', 'frost'], 'frost'), { x: 330 + i * 420, y: 480, w: 380, from: 'fade' })); s.sound('bad'); } } },
      { say: 'So everybody begs to be read first, in one sentence. {yes} Talk about the damage, {no} never the picture!', show(s) { s.clear(); cast(s, { 0: 'beg', 1: 'think', 2: 'think', 3: 'sit' }); }, on: { yes(s) { said(s, 'yes', '“It is half gone!”', true, 560); s.sound('pop'); }, no(s) { said(s, 'no', '“It has four legs!”', false, 1360); s.sound('bad'); } } },
      { by: 'Ana', say: 'One more hit, and nobody will ever read mine!', show(s) { s.drop('yes'); s.drop('no'); } },
      { by: 'Dov', say: 'Mine can take it. Probably.' },
      { say: 'Then you all vote. Dov believes Ana.', hold: 3600, async show(s) { s.clear(); s.table('vote'); s.phone(3, 'vote'); await s.wait(1000); await tap(s, 3, ['.pick-stone', 'text=Lock it in']); } },
      { say: 'Three votes. You read Ana’s stone now.', hold: 3700, show(s) { s.hide(3); s.table('ana-three-votes'); } },
    ] },
    { title: 'Reading a stone', card: false, beats: [
      { say: 'The cloth comes off. What did Ana carve?', hold: 3000, show(s) { s.table('horse-uncovered'); } },
      { say: 'Ana stays silent. The others first guess alone, without a word.', hold: 5000, async show(s) { s.hide(); [1, 2, 3].forEach((i) => s.phone(i, 'horse-guess-alone')); await s.wait(700); for (const [i, w] of [[1, 'Horse'], [2, 'Dog'], [3, 'Horse']]) { await s.tap(i, 'text=' + w, { travel: 480, after: 60 }); s.ring(i, '.word[aria-pressed=true]', w); } } },
      { say: 'Then you talk.', show(s) { s.hide(); stone(s, 'horse', 0, states(s, HORSE)[1], { w: 700 }); cast(s, { 1: 'think', 2: 'point<' }, { step: 1340, y: 560 }); } },
      { by: 'Cleo', say: 'Short legs. That is a dog.' },
      { by: 'Ben', say: 'No, the Flood took the legs! Look at that neck.' },
      { say: 'Then you lock the answer that counts. Cleo changes to horse.', hold: 3900, async show(s) { s.clear(); s.table('horse-talk'); s.phone(2, 'horse-cleo-still-thinking'); await s.wait(1300); await tap(s, 2, ['text=Horse', 'text=Lock my answer']); } },
      { say: 'And now, time runs backwards.', hold: 3600, async show(s) { s.hide(2); s.table('horse-hush'); await s.wait(1100); s.table('horse-undo-flood'); } },
      { say: 'It was a horse! {votes} And all three are right.', hold: 4600, show(s) { s.table('horse-word'); }, on: { async votes(s) { for (const n of [1, 2, 3]) { s.table('horse-vote-' + n); await s.wait(1000); } } } },
      { say: 'So the fire grows. Five and one make six.', hold: 3500, show(s) { s.table('horse-fire'); s.look('table', { x: 180, y: 560, w: 760, h: 330 }, { zoom: 1.6 }); } },
      { say: 'But {two} two right changes nothing. {one} One right costs one flame. {none} And nobody right costs three!', show(s) { s.hide(); card(s, 0, '3 right', '+1', 'up'); }, on: { two(s) { card(s, 1, '2 right', '0', 'same'); s.sound('pop'); }, one(s) { card(s, 2, '1 right', '−1', 'down'); s.sound('pop'); }, none(s) { card(s, 3, 'Nobody', '−3', 'out'); s.sound('bad'); } } },
    ] },
    { title: 'Can you save a picture?', kicker: 'Example', beats: [
      { say: 'Yes! You each have two gifts, once per game: {cloak} a Cloak, {memory} and a Memory.', gap: 1300, show(s) { gift(s, 'cloak', 'cloakToken', 'Cloak', 'blocks the next disaster for somebody else’s stone', 560); gift(s, 'memory', 'memoryToken', 'Memory', 'brings back one lost line of your own', 1360); }, on: { cloak(s) { named(s, 'cloak'); }, memory(s) { named(s, 'memory'); } } },
      { say: 'You place the Cloak while you vote, in secret. Ben chose Cleo’s stone.', hold: 5600, async show(s) { s.clear(); s.phone(1, 'vote'); s.put('cloak', s.A.cloakToken({ size: 300 }), { x: 430, y: 480, w: 300, z: 3 }); s.put('cleo', covered(s, 2, ['flood']), { x: 1480, y: 490, w: 460, from: 'fade' }); await s.wait(700); await tap(s, 1, ['.pick-stone', 'text=Use my Cloak?']); await s.wait(350); await s.tap(1, '.ask .btn-stone', { n: 1 }); s.ring(1, '.cloak-row'); s.move('cloak', { x: 1480, y: 330, scale: 1.3, ms: 700 }); await s.wait(700); s.drop('cloak'); s.put('cleo', covered(s, 2, ['flood'], null, true), { x: 1480, y: 490, w: 460, from: 'fade' }); s.sound('good'); await s.wait(200); await tap(s, 1, ['text=Lock it in']); } },
      { say: 'Here comes the Frost. And Cleo’s stone is not touched!', hold: 5000, async show(s) { s.clear(); s.hide(1); s.table('frost-strikes-cloak-blocks'); await s.wait(1500); s.look('table', { x: 20, y: 200, w: 920, h: 360 }, { zoom: 1.5 }); await s.wait(1300); s.ring('table', '[data-k=st2]'); } },
      { say: 'You beg and vote again. Now you read Ben’s stone.', show(s) { s.hide(); stone(s, 'el', 1, states(s, ELEPHANT)[2], { w: 700 }); cast(s, { 0: 'think', 3: 'point<' }, { step: 1340, y: 560 }); } },
      { by: 'Dov', say: 'A teapot. There is the spout.' },
      { say: 'Ben stays silent, but uses the Memory. One lost line comes back.', hold: 5000, async show(s) { s.clear(); s.phone(1, 'elephant-three-guesses'); s.table('elephant-three-guesses'); await s.wait(1300); await tap(s, 1, ['[aria-label="Line 4"]', 'text=Bring back line 4']); await s.wait(400); await tap(s, 1, ['text=Yes, bring it back']); } },
      { by: 'Ana', say: 'It’s a trunk! It’s an elephant!', hold: 3600, show(s) { s.hide(1); s.table('elephant-trunk-back'); s.look('table', { x: 195, y: 158, w: 560, h: 584 }, { zoom: 1.35 }); } },
      { say: 'It is! And now you have seven flames.', hold: 3500, show(s) { s.look('table'); s.table('elephant-fire'); } },
    ] },
    { title: 'What if you cannot agree?', kicker: 'Example', beats: [
      { say: 'Dov’s stone was hit three times. One surprise even added a smile! {or} Umbrella, or mushroom?', show(s) { stone(s, 'm', 3, states(s, MUSHROOM)[3], { w: 660 }); }, on: { or(s) { s.put('w1', s.A.wordTablet('Umbrella', { h: 100, size: 38 }), { x: 330, y: 500, w: 440 }); s.put('w2', s.A.wordTablet('Mushroom', { h: 100, size: 38 }), { x: 1590, y: 500, w: 440 }); s.sound('pop'); } } },
      { by: 'Ana', say: 'All three on umbrella?', show(s) { s.drop('w1'); s.drop('w2'); cast(s, { 0: 'point', 2: 'think' }, { step: 1340, y: 560 }); } },
      { by: 'Cleo', say: 'Too risky. I will take mushroom.' },
      { say: 'It was a mushroom! {fire} One right answer, so you only lose one flame.', hold: 5300, show(s) { s.clear(); s.table('mushroom-word'); }, on: { async fire(s) { await s.wait(300); s.table('mushroom-fire'); s.look('table', { x: 180, y: 560, w: 760, h: 330 }, { zoom: 1.6 }); } } },
      { say: 'All on umbrella would have cost three! In doubt, split your answers.', show(s) { s.hide(); s.put('a', s.h('div.tw-l-card.down', 'Split answers', s.h('b', '−1'), '7 → 6'), { x: 600, y: 500, w: 560 }); s.put('b', s.h('div.tw-l-card.out', 'All on umbrella', s.h('b', '−3'), '7 → 4'), { x: 1320, y: 500, w: 560 }); } },
    ] },
    { title: 'How it ends', beats: [
      { say: 'After four stones, everybody carves once more.', hold: 3300, show(s) { s.table('second-winter'); } },
      { say: 'The very last stone counts double. {out} And if nobody can read it, the fire goes out!', hold: 6000, show(s) { s.table('last-stone-strike'); s.look('table', { x: 200, y: 160, w: 560, h: 200 }, { zoom: 1.5 }); }, on: { out(s) { s.ring('table', '[data-k=dbl3]'); } } },
      { say: 'Phew! Three right, so four flames become six.', hold: 4000, show(s) { s.look('table'); s.table('snail-fire'); } },
      { say: 'If the fire dies, you all lose. {win} One flame left at the end, and you all win!', hold: 5600, show(s) { s.hide(); s.put('fire', s.A.fire({ flames: 0 }), { x: 960, y: 560, w: 520 }); [260, 580, 1340, 1660].forEach((x, i) => s.put('p' + i, person(s, i, 'doom'), { x, y: 610, w: 330, from: 'fade' })); }, on: { win(s) { s.clear(); s.table('fire-still-burns'); } } },
    ] },
    { title: 'Remember three things', card: false, beats: [
      { say: 'One: carve simply, and plan for the weather.', show(s) { s.list('Remember three things', ['Carve simply, and plan for the weather.']); s.sound('pop'); } },
      { say: 'Two: beg about the damage, never about the picture.', show(s) { s.list('Remember three things', ['', 'Beg about the damage, never about the picture.']); s.sound('pop'); } },
      { say: 'Three: guess alone, then talk. In doubt, split.', show(s) { s.list('Remember three things', ['', '', 'Guess alone, then talk. In doubt, split.']); s.sound('pop'); } },
      { say: 'Now go and carve something terrible. Stay warm!', hold: 3400, show(s) { s.clear(); s.put('fire', s.A.fire({ flames: 8 }), { x: 960, y: 540, w: 560 }); [260, 580, 1340, 1660].forEach((x, i) => s.put('p' + i, person(s, i, 'cheer'), { x, y: 610, w: 330, from: 'up' })); s.sound('end'); } },
    ] },
  ],
};
