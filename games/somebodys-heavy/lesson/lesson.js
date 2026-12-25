// How to play Somebody's Heavy. Words, pictures and example rounds; see tools/video/GUIDE.md
const NAMES = ['Ana', 'Ben', 'Cleo', 'Dov'], TITLE = 'Remember three things';
const tap = async (s, seat, list) => { for (const x of list) await s.tap(seat, x, { travel: 400, after: 80 }); };
const play = async (s, list, ms) => { for (const x of list) { s.table(x); await s.wait(ms); } };
// A paper with a few words, beside a phone or a person
const paper = (s, id, cls, parts, at) => s.put(id, s.h('div.he-note', { class: cls }, ...parts), { w: 330, over: true, ...at });
const versus = (s, id, cls, a, x, b, y, at) => paper(s, id, cls, [s.h('small', a), typeof x === 'object' ? x : s.h('b', String(x)), s.h('hr'), s.h('small', b), typeof y === 'object' ? y : s.h('b.now', String(y))], at);
const relic = (s, w, f, size = 150) => s.A.relic(w, f, { size });
// The cage on its rope
const rig = (s, o = {}) => s.h('div.he-rig', s.A.rope(o.rope ?? 420, { width: 46, state: o.state || 'calm' }), s.A.cage({ size: 460, load: o.load || 0, mood: o.mood || 'smug' }));
const who = (s, seat, mood, look, size) => s.h('div.he-who', s.A.hunter(seat, { size, mood, look }), s.h('b', NAMES[seat]));
const dawn = (s) => { const e = s.A.dawnScene({ bleed: 240 }); e.setAttribute('preserveAspectRatio', 'xMidYMid slice'); return s.h('div.he-full', e); };
// Places on the table, 1440 x 900
const shelf = (n) => ({ x: 363 + [96, 238, 380, 522, 664][n - 1] * 0.94 - 62, y: 326, w: 124, h: 236 }); // the relic of this weight in the room
const ROOM = { x: 470, y: 406, w: 500, h: 200 }, SIGN = { x: 420, y: 270, w: 600, h: 380 }, CARD = { x: 400, y: 452, w: 640, h: 226 };
const WEIGH = { x: 24, y: 72, w: 346, h: 190 }, SAY = { x: 1070, y: 72, w: 346, h: 190 };
const bag = (n, h = 300) => ({ x: 98 + 320 * n, y: 372, w: 284, h }); // somebody's bag, when the four stand in a row
const EACH = [0, 1, 2, 3], over = (i) => 780 + 340 * i - 80;

const film = {
  theme: { font: "Rockwell,'Roboto Slab',Georgia,serif", bg: '#2A2436', ink: '#F1E4C8', accent: '#E0A13A', dark: '#14121F' },
  backdrop: (s) => s.A.shaftScene({ floor: 0, bleed: 240 }),
  avatar: (seat, s) => s.A.hunter(seat, { mood: seat % 2 ? 'innocent' : 'sly', look: seat < 2 ? 1 : -1 }),
  chapters: [
    { title: 'The aim', beats: [
      { say: 'This is Somebody’s Heavy. {cage} You are four treasure hunters, in one cage, on one rope.', show(s) { s.cover(); }, on: { cage(s) { s.drop('cover', true); s.put('rig', rig(s), { x: 960, y: 420, from: 'drop' }); s.sound('thud'); } } },
      { say: 'Grab treasure, {up} bring it up to daylight, {coins} and it turns into coins. The most coins wins.', hold: 5600,
        show(s) { s.put('a', relic(s, 5, 4), { x: 420, y: 640, w: 220, from: 'left', z: 3 }); s.put('b', relic(s, 4, 3), { x: 1500, y: 640, w: 200, from: 'right', z: 3 }); setTimeout(() => { s.move('a', { x: 930, y: 690, scale: 0.3 }); s.move('b', { x: 990, y: 690, scale: 0.3 }); }, 550); },
        on: { up(s) { s.drop('a'); s.drop('b'); s.move('rig', { y: -500, ms: 700 }); setTimeout(() => { s.put('dawn', dawn(s), { x: 960, y: 540, w: 1920, from: 'fade' }); s.put('rig', rig(s, { rope: 300 }), { x: 960, y: 1300, from: 'fade', z: 2 }); s.move('rig', { y: 300, ms: 900 }); }, 500); },
          coins(s) { setTimeout(() => { s.put('pile', s.A.treasurePile(60, { size: 420 }), { x: 960, y: 790, w: 470, from: 'up', z: 4 }); s.sound('good'); }, 700); } } },
      { say: 'But if you are too heavy together, {snap} the rope snaps. {lie} And anybody may lie.', show(s) { s.clear(); s.put('rig', rig(s, { state: 'screaming', mood: 'shock', load: 30 }), { x: 960, y: 420, from: 'fade' }); },
        on: { snap(s) { s.drop('rig', true); s.put('end', s.A.ropeEnd({ dir: 1, width: 60 }), { x: 960, y: 220, w: 420, from: 'fade' }); s.put('fall', s.A.cage({ size: 460, load: 30, mood: 'shock' }), { x: 960, y: 640, w: 460, from: 'fade' }); s.move('fall', { y: 1500, rotate: 25, ms: 1000, ease: 'ease-in' }); s.sound('bad'); },
          lie(s) { s.clear(); EACH.forEach((i) => s.put('h' + i, who(s, i, i % 2 ? 'innocent' : 'sly', i < 2 ? 1 : -1, 360), { x: 300 + 440 * i, y: 520, from: 'up' })); } } },
    ] },
    { card: 1300, title: 'Your strand is a secret', beats: [
      { say: 'The rope is four strands, one for each of you. {sum} Add them up, and that is how much it can hold.', show(s) { EACH.forEach((i) => { s.put('s' + i, s.h('div.he-who', s.A.strand(i, { length: 420, size: 150, strain: 0 }), s.h('b', NAMES[i])), { x: 480 + 320 * i, y: 370, from: 'drop' }); }); }, on: { sum(s) { s.sum([{ t: '?', by: 0 }, '+', { t: '?', by: 1 }, '+', { t: '?', by: 2 }, '+', { t: '?', by: 3 }, '=', { t: 'the rope' }], { step: 160 }); } } },
      { say: 'Only your own phone shows your strand. {seven} Ana’s really holds seven.', show(s) { s.clear(); s.phone(0, 'your-strand'); s.ring(0, '.hero'); }, on: { seven(s) { paper(s, 'v', '', [s.h('small', 'Really holds'), s.h('b', '7')], { x: 1420, y: 400, from: 'right' }); } } },
      { say: 'Now tell the others a number. You may lie. {four} Ana says four.', hold: 4600, on: { async four(s) { await tap(s, 0, ['[aria-label="Tell them 4"]']); versus(s, 'v', 'bad', 'Really holds', 7, 'Ana says', 4, { x: 1420, y: 480, from: 'fade' }); await tap(s, 0, ['text=Tell them 4']); } } },
      { say: 'Why? If the rope sounds weak, {fear} the others may throw their treasure away.', show(s) { s.clear(); s.hide(); s.put('ana', who(s, 0, 'sly', 1, 420), { x: 400, y: 600, from: 'left' }); [1, 2, 3].forEach((i) => s.put('o' + i, who(s, i, 'innocent', -1, 280), { x: over(i), y: 560, from: 'right' })); s.put('say', s.h('div.he-talk', 'Mine only holds four!'), { x: 470, y: 210 }); },
        on: { fear(s) { [1, 2, 3].forEach((i) => { s.put('o' + i, who(s, i, 'shock', -1, 280), { x: over(i), y: 560, from: 'still' }); s.put('r' + i, relic(s, i + 1, i), { x: over(i) + 125, y: 640, w: 140, z: 4 }); setTimeout(() => s.move('r' + i, { y: 1250, rotate: 140, ms: 1300, ease: 'ease-in' }), 500 + 300 * i); }); s.sound('thud'); } } },
      { say: 'The Mac adds up what you all said: nineteen. True? Nobody knows.', show(s) { s.clear(); s.table('your-strand'); s.look('table', { x: 1060, y: 52, w: 370, h: 700 }, { zoom: 1.28 }); setTimeout(() => s.table('four-numbers'), 400); setTimeout(() => s.ring('table', SAY), 1700); } },
    ] },
    { card: 1300, title: 'Going down: who takes what?', beats: [
      { say: 'On floor one, five relics are waiting. {idol} The idol weighs five, and pays eleven coins.', hold: 6300, async show(s) { s.table('down-to-floor-1'); await s.wait(1700); s.table('who-takes-what'); s.look('table', ROOM, { zoom: 1.6 }); }, on: { async idol(s) { await s.wait(500); s.ring('table', shelf(5)); } } },
      { say: 'First, make a deal, out loud.', gap: 200 },
      { by: 'Ana', say: 'The idol is mine.', gap: 200, show(s) { s.ring('table', shelf(5), 'Ana', { stay: true }); } },
      { by: 'Ben', say: 'I take the urn.', gap: 200, show(s) { s.ring('table', shelf(4), 'Ben', { stay: true }); } },
      { by: 'Cleo', say: 'The drum.', gap: 200, show(s) { s.ring('table', shelf(3), 'Cleo', { stay: true }); } },
      { by: 'Dov', say: 'Just the little mask for me.', show(s) { s.ring('table', shelf(2), 'Dov', { stay: true }); } },
      { say: 'Then everyone picks one in secret. Ana takes the idol. {dov} But Dov takes it too!', hold: 6700, async show(s) { s.clear(); s.hide(); s.phone(0, 'reach-1'); s.phone(3, 'reach-1'); await s.wait(900); await s.tap(0, '.card', { n: 4 }); await s.wait(300); await tap(s, 0, ['text=Lock it in']); s.phone(0, 'reach-1-ana'); },
        on: { async dov(s) { await s.tap(3, '.card', { n: 4 }); versus(s, 'v', 'bad', 'Dov promised', relic(s, 2, 1), 'Dov grabs', relic(s, 5, 1), { x: 1660, y: 480, w: 320, from: 'right' }); s.sound('bad'); await s.wait(700); await tap(s, 3, ['text=Lock it in']); s.phone(3, 'reach-1-dov'); } } },
      { say: 'Two hands on one relic: {dust} it crumbles. Nobody gets it.', hold: 4900, async show(s) { s.clear(); s.hide(); s.table('grab-1-dark'); s.look('table', ROOM, { zoom: 1.6 }); await s.wait(900); s.table('grab-1-taken'); }, on: { async dust(s) { await s.wait(350); s.table('grab-1-crumbles'); s.ring('table', shelf(5), 'Ana and Dov'); } } },
      { say: 'The Mac shows what you all weigh: seven. But not who carries it.', show(s) { s.table('grab-1-weight'); s.look('table', { x: 20, y: 90, w: 380, h: 420 }, { zoom: 1.9 }); s.ring('table', WEIGH); } },
    ] },
    { card: 1300, title: 'Deeper, or up?', beats: [
      { say: 'Now you vote. Deeper down, relics pay more. {lift} But every floor is one more lift for the rope.', show(s) { s.table('deeper-or-up'); s.look('table', SIGN, { zoom: 1.9 }); }, on: { lift(s) { s.ring('table', 'text=1 more lift'); } } },
      { say: 'Ana and Dov have empty bags. {vote} They both vote deeper, and two votes are enough.', hold: 5200, gap: 300, show(s) { s.hide(); s.phone(0, 'vote-1'); s.phone(3, 'vote-1'); s.ring(0, '.secrets > div', { n: 2 }); s.ring(3, '.secrets > div', { n: 2 }); }, on: { async vote(s) { await s.tap(0, '.card', { n: 0, travel: 350 }); await s.tap(3, '.card', { n: 0, travel: 350 }); } } },
      { say: 'Floor two. Here, nobody clashes. {w} Now you weigh twenty-one. {v} You vote again: three say up.', hold: 9000, async show(s) { s.hide(); s.table('floor-2-relics', { fresh: true }); await s.wait(1000); s.table('grab-2-taken'); }, on: { w(s) { s.table('grab-2-weight'); s.ring('table', WEIGH); }, v(s) { s.clear(); s.table('vote-2-count'); } } },
    ] },
    { card: 1300, title: 'Will the rope hold?', beats: [
      { say: 'You weigh more {say} than you said it holds. Now you argue!', show(s) { s.table('argue-1'); s.ring('table', WEIGH); }, on: { say(s) { s.ring('table', SAY); } } },
      { by: 'Dov', say: 'Ben, your bag looks heavy.', show(s) { s.hide(); s.people(); } },
      { by: 'Ben', say: 'Mine? Light as a feather.' },
      { say: 'Ben’s phone knows better: eight.', hold: 3000, gap: 300, show(s) { s.clear(); s.phone(1, 'argue-1'); s.ring(1, '.secrets > div', { n: 2 }); paper(s, 'v', 'bad', [s.h('small', 'Ben’s bag weighs'), s.h('b.now', '8')], { x: 1420, y: 400, from: 'right' }); } },
      { say: 'Now you may each throw one relic away, in secret. {no} This time, nobody does.', hold: 5300, async show(s) { s.drop('v'); s.phone(1, 'throw-1'); await s.wait(400); s.ring(1, '.card', { n: 0 }); s.ring(1, '.card', { n: 1 }); }, on: { async no(s) { await tap(s, 1, ['text=Nothing']); await s.wait(250); await tap(s, 1, ['text=Lock it in']); s.phone(1, 'throw-1-ben'); } } },
      { say: 'Will it hold?', hold: 4300, async show(s) { s.hide(); await play(s, ['lift-1-ana', 'lift-1-ben', 'lift-1-cleo', 'lift-1-dov', 'lift-1-silence'], 780); } },
      { say: 'It screams, but it holds. {spare} That means one to spare, or none.', lead: 1700, show(s) { s.table('lift-1-holds'); }, on: { spare(s) { s.ring('table', CARD); } } },
      { say: 'After each lift, one strand gets weaker. {cleo} Only Cleo is told: from six down to two.', show(s) { s.table('strand-frays'); }, on: { cleo(s) { s.hide('table'); s.phone(2, 'strand-frays'); s.ring(2, '.plate'); paper(s, 'v', 'bad', [s.h('small', 'Cleo’s strand'), s.h('b', '6'), s.h('small', 'now'), s.h('b.now', '2')], { x: 1420, y: 480, from: 'right' }); } } },
      { say: 'While you argue, you may change your number. Will Cleo?', show(s) { s.clear(); s.phone(2, 'argue-2'); s.ring(2, '.tiles'); } },
      { by: 'Cleo', say: 'Mine is fine!', hold: 2300, show(s) { s.clear(); s.hide(); s.people({ seats: [2] }); versus(s, 'v', 'bad', 'Cleo says', 6, 'Really holds', 2, { x: 1420, y: 560, from: 'fade' }); } },
      { say: 'One more lift to daylight. {throw} Now Ben secretly throws an urn, weighing four.', hold: 5200, show(s) { s.clear(); s.phone(1, 'throw-2'); }, on: { async throw(s) { await s.tap(1, '.card', { n: 0 }); await s.wait(700); await tap(s, 1, ['text=Lock it in']); s.phone(1, 'throw-2-ben'); } } },
      { say: 'Everyone sees it fall. Nobody knows who threw it. {now} Now you weigh seventeen.', hold: 5000, show(s) { s.hide(); s.table('throw-2-dark'); setTimeout(() => s.table('ben-threw'), 300); }, on: { now(s) { s.ring('table', WEIGH); } } },
      { say: 'It holds! {day} Daylight! Now your relics pay their coins.', hold: 7200, lead: 1900, show(s) { s.table('lift-2-holds', { fresh: true }); }, on: { async day(s) { s.table('daylight-light'); await s.wait(1900); s.table('daylight'); } } },
      { say: 'Ben’s bag pays eleven. {four} The thrown urn still pays its weight: four. {all} Fifteen in all.', show(s) { s.look('table', bag(1, 520), { zoom: 1.75 }); }, on: { four(s) { s.ring('table', 'text=threw 4'); }, all(s) { s.sound('good'); } } },
    ] },
    { card: 1300, title: 'What if nobody throws?', kicker: 'Example', beats: [
      { say: 'The same last lift again. But this time, nobody throws.', show(s) { s.table('snap-nobody-threw'); } },
      { say: 'Snap!', lead: 500, hold: 1700, gap: 100, async show(s) { s.table('snap-lift-silence'); await s.wait(250); s.table('snap-crack'); } },
      { say: 'The strands really held eighteen. You weighed twenty-one.', lead: 1500, async show(s) { await play(s, ['snap-truth-ana', 'snap-truth-ben', 'snap-truth-cleo', 'snap-truth-dov', 'snap-sum'], 480); } },
      { say: 'The heaviest bag loses everything: {ben} Ben’s.', hold: 3700, show(s) { s.table('snap-bags'); }, on: { ben(s) { s.ring('table', bag(1)); } } },
      { say: 'Everyone else loses the best half. {one} Only one relic? Then that goes too.', hold: 5600, show(s) { s.table('snap-losses'); }, on: { one(s) { s.ring('table', bag(0, 440)); s.ring('table', bag(3, 440)); } } },
    ] },
    { card: 1300, title: 'Who has the heaviest bag?', kicker: 'Example', beats: [
      { say: 'Once in the game, you may search a bag instead of throwing. {ben} Ana says Ben’s is the heaviest.', hold: 6200, async show(s) { s.phone(0, 'throw-2'); await s.wait(1000); await tap(s, 0, ['text=Search']); }, on: { async ben(s) { await tap(s, 0, ['.person']); await s.wait(300); await tap(s, 0, ['text=Lock it in']); s.phone(0, 'search-ana-locked'); } } },
      { say: 'Right! {pay} Ben loses an urn, and Ana gets its eleven coins in daylight.', lead: 1700, async show(s) { s.hide(); s.table('search-ana-names-ben'); await s.wait(700); s.table('search-bag-opens'); }, on: { pay(s) { s.table('search-ben-pays'); } } },
      { say: 'But pick wrong, and your own heaviest relic goes instead.', hold: 4600, show(s) { s.table('wrong-ana-pays'); } },
    ] },
    { card: 1300, title: 'The last one counts double', beats: [
      { say: 'You play three expeditions, each with a new rope. {two} The last one counts double.', show(s) { [1, 2, 3].forEach((n) => s.put('c' + n, s.h('div.he-who', s.A.cage({ size: 360 }), s.h('b', n === 3 ? 'Expedition 3: x 2' : 'Expedition ' + n)), { x: 420 + 540 * (n - 1), y: 500, from: 'drop' })); }, on: { two(s) { s.move('c3', { scale: 1.25 }); s.sound('good'); } } },
      { say: 'So Cleo’s last bag pays forty-four, not twenty-two. {win} And Cleo wins!', hold: 6700, show(s) { s.clear(); s.table('last-trip-bags'); s.look('table', bag(2, 520), { zoom: 1.75 }); }, on: { win(s) { s.look('table'); s.table('winner'); s.sound('end'); } } },
    ] },
    { card: false, title: TITLE, beats: [
      { say: 'Remember three things. {one} Never pick the same relic as somebody else.', show(s) { s.list(TITLE, []); }, on: { one(s) { s.list(TITLE, ['Never pick the same relic as somebody else.']); s.sound('pop'); } } },
      { say: 'If the rope snaps, the heaviest bag loses everything.', show(s) { s.list(TITLE, ['', 'If the rope snaps, the heaviest bag loses everything.']); s.sound('pop'); } },
      { say: 'The numbers may be lies, so watch their faces.', show(s) { s.list(TITLE, ['', '', 'The numbers may be lies. Watch their faces.']); s.sound('pop'); } },
      { say: 'Down you go. Hold on tight!', hold: 3000, show(s) { s.clear(); s.put('rig', rig(s, { rope: 520 }), { x: 960, y: 330, from: 'fade' }); s.move('rig', { y: 480, ms: 3000 }); s.sound('end'); } },
    ] },
  ],
};
for (const c of film.chapters) for (const b of c.beats) b.gap = b.gap ?? 340; // a slightly brisker pace than usual
export default film;
