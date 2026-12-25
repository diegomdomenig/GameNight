// How to play Four Traps for Uncle Reggie. Words, pictures and example nights; see tools/video/GUIDE.md
const DEVICE = ['piano', 'rug', 'moose', 'cannon'];
const TOP = 52; // the table's own top bar
const note = (seat, round) => ({ x: 928 + round * 246, y: TOP + 130 + seat * 145, w: 238, h: 134 });
const NOTES = { x: 918, y: TOP + 122, w: 506, h: 590 };
const ROOM = { conservatory: { x: 592, y: 268, w: 264, h: 156 }, dining: { x: 322, y: 268, w: 256, h: 156 }, kitchen: { x: 457, y: 438, w: 399, h: 154 } };
const room = (id) => ({ ...ROOM[id], y: ROOM[id].y + TOP });
const HOURS = { x: 24, y: TOP + 642, w: 853, h: 66 };
const bill = (k) => ({ x: 20 + k * 350, y: TOP + 104, w: 340, h: 566 }); // a score card
// A fact as a picture: the room, the hour, and what was there
const fact = (s, title, pic, wide, where, hour) => s.h('div.ft-fact', s.h('h3', title), s.h('div.pic', s.A.roomPicture(where, { plate: false }), s.h('div.on', { style: { width: wide } }, pic)), s.h('div.at', s.A.clockFace(hour), `${s.A.ROOMS[where].name}, ${hour}`));
const trapFact = (s, title = 'A trap') => fact(s, title, s.A.trap('piano', { state: 'set' }), '46%', 'conservatory', '11pm');
const herFact = (s, where = 'conservatory', hour = '11pm', title = 'Aunt Prudence') => fact(s, title, s.A.victim('prudence', { look: [0, -1] }), '37%', where, hour);
const pay = (s, title, rows) => s.h('div.ft-pay', s.h('h3', title), rows.map(([a, b]) => s.h('p', a, s.h('b', b))));
const hit = (k) => document.querySelectorAll('.ft-pay p').forEach((e, i) => e.classList.toggle('hit', i === k));
// The owner of a phone, large, at its left
const face = (s, i, mood) => s.put('face', s.A.heir(i, { color: s.players[i].color, mood, look: [1, 0] }), { x: 400, y: 500, w: 420, from: 'left' });
// The hint of one hour: large pictures of its rooms, for the places beside the phone
const hint = (s, hour, rooms) => s.h('div.ft-fact.ft-hint', s.h('div.at', s.A.clockFace(hour), hour), s.h('div.row', rooms.map((id) => s.h('div', s.h('div.pic', s.A.roomPicture(id, { plate: false })), s.A.ROOMS[id].name))));

export default {
  theme: { font: 'Baskerville,"Hoefler Text",Georgia,serif', bg: '#2A2140', ink: '#F3E6C8', accent: '#F6C45A', dark: '#1C1524' },
  backdrop: (s) => s.A.hallScene({ tone: 'plum' }),
  avatar: (i, s) => s.A.heir(i, { color: s.players[i].color, mood: ['sly', 'calm', 'smug', 'calm'][i] }),
  pronounce: { Reggie: 'Redgy' },
  chapters: [
    { title: 'The aim', beats: [
      { say: 'Your awful rich relatives are visiting. And you would all love to inherit.', show(s) { s.cover(); } },
      { say: 'Every night, one relative walks through the mansion. {traps} And each of you has secretly set one trap.', async show(s) { s.clear(); const k = 1.2, at = (r) => ({ x: 420 + k * s.A.ROOMS[r].stand.x, y: 126 + k * s.A.ROOMS[r].stand.y - 66 });
        const m = s.A.mansion({ light: 'full' }); s.put('house', m, { y: 510, w: 1080, from: 'fade' }); s.put('her', s.A.victim('prudence'), { ...at('library'), w: 104, from: 'fade', z: 2 }); await s.wait(700); s.move('her', { ...at('dining'), ms: 1300, ease: 'linear' }); await s.wait(1500); s.move('her', { ...at('conservatory'), ms: 1300, ease: 'linear' }); },
        on: { traps(s) { s.clear(); s.people({ y: 580 }); DEVICE.forEach((d, i) => s.put('t' + i, s.A.trap(d, { state: 'set' }), { x: 345 + 410 * i, y: 350, w: 330, from: 'drop' })); s.sound('thud'); } } },
      { say: 'By morning, the relative is dead. Nobody is told whose trap did it, not even the killer.', show(s) { s.clear(); s.table('morning'); } },
      { say: 'You score by naming the killer. {away} Or, if it was you, by getting away with it.', show(s) { s.hide(); s.put('cleo', s.A.heir(2, { color: s.players[2].color, mood: 'smug', look: [1, 0] }), { x: 270, y: 500, w: 340, from: 'left' }); s.put('ana', s.A.heir(0, { color: s.players[0].color, mood: 'shock', look: [-1, 0] }), { x: 730, y: 500, w: 340 });
        const v = s.svg('', '0 0 1000 300'); v.append(s.A.accuseArrow({ x: 270, y: 190 }, { x: 660, y: 180 }, { color: s.players[2].color, lift: 110 })); s.put('arrow', v, { x: 500, y: 270, w: 1000, from: 'fade' }); s.put('l1', 'Name the killer', { x: 500, y: 790 }); },
        on: { away(s) { s.put('halo', s.A.innocent(0, { color: s.players[0].color }), { x: 1430, y: 480, w: 620, from: 'right' }); s.put('l2', 'Or get away with it', { x: 1430, y: 790 }); } } },
      { say: 'Most points after three nights wins the mansion.', show(s) { s.clear(); s.put('house', s.A.mansion({ light: 'full' }), { y: 520, w: 1120, from: 'fade' }); s.put('crown', s.A.crown(), { x: 960, y: 130, w: 300, from: 'drop', z: 3 }); s.sound('good'); } },
    ] },
    { title: 'The Mac and your phone', card: 1350, beats: [
      { say: 'The Mac is for everybody. Your phone is secret: never show it.', show(s) { s.table('night1-portrait'); s.phone(0, 'night1-portrait'); } },
      { say: 'Tonight’s guest is Aunt Prudence. {nine} At nine, she leaves the Dining Hall.', show(s) { s.hide(0); }, on: { nine(s) { s.table('night1-doors'); s.ring('table', room('dining'), '9pm', { pad: 0 }); } } },
      { say: 'Then, every hour until two, she takes one door or one ladder.', show(s) { s.ring('table', HOURS); } },
    ] },
    { title: 'Night one: set your trap', card: 1350, beats: [
      { say: 'A trap is one room, at one hour. Your phone gives you two hints to choose from.', show(s) { s.phone(0, 'traps-empty'); s.put('mine', s.A.trap('piano', { state: 'set' }), { x: 390, y: 420, w: 440, from: 'drop' }); s.put('ml', 'Ana’s trap', { x: 390, y: 690 }); s.put('when', s.A.clockFace('11pm'), { x: 1530, y: 420, w: 300 }); s.put('wl', 'One room, one hour', { x: 1530, y: 690 }); } },
      { say: 'At eleven, she is in one of these three rooms. {one} At one o’clock, in one of these two.', show(s) { ['mine', 'ml', 'when', 'wl'].forEach((k) => s.drop(k)); s.ring(0, '.scrap.torn', { pad: 2 }); s.put('h11', hint(s, '11pm', ['kitchen', 'conservatory', 'dining']), { x: 380, y: 470, w: 690, from: 'left' }); },
        on: { one(s) { s.ring(0, '.scrap.smudged', { pad: 2 }); s.put('h1', hint(s, '1am', ['gallery', 'dining']), { x: 1540, y: 470, w: 690, from: 'right' }); } } },
      { say: 'Two rooms are easier to hit. {first} But only the first trap to catch her kills.', show(s) { s.put('easy', 'Easier to hit', { x: 1540, y: 700 }); }, on: { first(s) { s.put('early', 'But this is earlier', { x: 380, y: 700 }); } } },
      { say: 'So Ana goes early, and taps the Conservatory, at eleven.', hold: 4800, async show(s) { ['easy', 'early', 'h1'].forEach((k) => s.drop(k)); await s.tap(0, '.scrap.torn .room', { n: 1 }); s.phone(0, 'traps-ana-aims'); await s.wait(600); await s.tap(0, '.go'); s.phone(0, 'traps-ana-set'); s.drop('h11'); s.put('trap', trapFact(s, 'Ana’s trap'), { x: 1530, y: 490, w: 620, from: 'right' }); } },
    ] },
    { title: 'The morning after', card: 1350, beats: [
      { say: 'Now each phone tells three true things. Everybody gets different ones.', show(s) { [0, 1, 2, 3].forEach((i) => s.phone(i, 'morning')); } },
      { say: 'Cleo learns where Ana’s trap was. {two} And two places where Aunt Prudence was.', async show(s) { s.only(2); await s.wait(500); s.ring(2, '.fact', { n: 0, pad: 4 }); s.put('a', trapFact(s, 'Ana’s trap'), { x: 390, y: 490, w: 620, from: 'left' }); },
        on: { two(s) { [1, 2].forEach((n) => s.ring(2, '.fact', { n, pad: 4 })); s.put('b', herFact(s, 'observatory', 'midnight'), { x: 1530, y: 282, w: 430, from: 'right' }); s.put('c', herFact(s, 'gallery', '1am'), { x: 1530, y: 722, w: 430, from: 'right' }); } } },
      { say: 'The proof is a trap and Aunt Prudence: same room, same hour.', hold: 4700, async show(s) { s.clear(); s.hide(); s.put('a', trapFact(s), { x: 400, y: 500, w: 620, from: 'left' }); s.put('b', herFact(s), { x: 1520, y: 500, w: 620, from: 'right' }); await s.wait(1900); s.move('a', { x: 640 }); s.move('b', { x: 1280 }); await s.wait(700); s.sound('good'); } },
    ] },
    { title: 'True, or a lie?', card: 1350, beats: [
      { say: 'Now everyone picks one statement to pin up. {real} It can be true, {lie} or a shameless lie.', show(s) { s.phone(0, 'first-blank'); face(s, 0, 'sly'); },
        on: { real(s) { s.ring(0, '.stack', { pad: 4 }); s.put('t', 'Something true you know', { x: 1510, y: 420 }); }, lie(s) { s.ring(0, '.pair', { pad: 4 }); s.put('l', 'Or any lie you like', { x: 1510, y: 608 }); } } },
      { by: 'Dov', say: 'At eleven, she was in the Conservatory.', lead: 1900, async show(s) { s.clear(); s.hide(); s.table('first-flip'); s.look('table', NOTES, { zoom: 1.45 }); await s.wait(1600); s.table('first-trail'); s.look('table', note(3, 0), { zoom: 2.3 }); s.ring('table', note(3, 0), { pad: 2 }); } },
      { by: 'Ana', say: 'At eleven, she was in the Kitchen.', show(s) { s.look('table', note(0, 0), { zoom: 2.3 }); s.ring('table', note(0, 0), { pad: 2 }); } },
      { say: 'A red thread! She can’t be in two rooms at once. Somebody is lying.', hold: 4500, show(s) { s.look('table', NOTES, { zoom: 1.45 }); s.table('first-threads1'); s.page('table', (w, d) => { d.querySelector('.banner.low').style.visibility = 'hidden'; }); } },
      { say: 'It is Ana, whose own trap was in the Conservatory. {but} So Ana puts her in the Kitchen.', show(s) { s.hide(); s.put('fox', s.A.heir(0, { color: s.players[0].color, mood: 'sly', look: [-1, 0] }), { x: 960, y: 620, w: 400 }); s.put('a', trapFact(s, 'Ana’s trap'), { x: 390, y: 480, w: 620, from: 'left' }); }, on: { but(s) { s.put('b', herFact(s, 'kitchen', '11pm', 'Ana says'), { x: 1530, y: 480, w: 620, from: 'right' }); } } },
      { say: 'Now you talk: accuse, bargain, bluff.', show(s) { s.clear(); s.people(); } },
      { by: 'Dov', say: 'So, who had a trap in the Conservatory?' },
      { by: 'Ana', say: 'Ben saw her in the Bedroom at two. Still alive!' },
      { say: 'Nice try. Once she is dead, her ghost walks on until two.', async show(s) { s.clear(); ['9pm', '10pm', '11pm', 'midnight', '1am', '2am'].forEach((t, i) => s.put('h' + i, s.h('div.ft-hour', s.h('div.who', s.A.victim('prudence', { ghost: i > 2 })), s.h('div.clock', s.A.clockFace(t)), t), { x: 210 + 300 * i, y: 520, from: i > 2 ? 'fade' : 'pop' })); s.put('pno', s.A.trap('piano', { state: 'sprung' }), { x: 810, y: 480, w: 300, from: 'drop', z: 3 }); } },
      { say: 'Everyone pins a second statement. {cleo} Cleo reveals Ana’s trap. {dov} It matches Dov’s card.', show(s) { s.clear(); s.table('second-hold'); s.look('table', NOTES, { zoom: 1.45 }); }, on: { cleo(s) { s.ring('table', note(2, 1), { pad: 2 }); }, dov(s) { s.ring('table', note(3, 0), { pad: 2 }); } } },
      { say: 'But the two cards from Ana match too, and they blame Dov. Who do you believe?', show(s) { s.ring('table', note(0, 0), { pad: 2 }); s.ring('table', note(0, 1), { pad: 2 }); } },
    ] },
    { title: 'The vote, and the truth', card: 1350, beats: [
      { say: 'You vote in secret. Ben believes Ana, and blames Dov.', hold: 5000, async show(s) { s.phone(1, 'vote-empty'); face(s, 1, 'calm'); s.put('pay', pay(s, 'Your vote', [['The killer', '+3'], ['An innocent', '−1']]), { x: 1530, y: 480, from: 'right' }); await s.wait(1300); await s.tap(1, '.vote .pick', { n: 2 }); await s.wait(400); await s.tap(1, '.go'); s.phone(1, 'vote-three-in'); } },
      { say: 'Ana and Ben blame Dov. Cleo and Dov blame Ana.', lead: 1200, hold: 5500, show(s) { s.clear(); s.hide(); s.table('main-ballots'); } },
      { say: 'Now the Mac replays the night, hour by hour.', hold: 3700, async show(s) { s.table('main-dark'); await s.wait(500); s.table('main-walk1'); } },
      { say: 'Eleven o’clock: the Conservatory.', lead: 900, hold: 3900, async show(s) { s.table('main-walk2', { fresh: false }); await s.wait(3200); s.table('main-freeze'); } },
      { say: 'Got her! But whose trap was it?', lead: 700, hold: 3000, show(s) { s.table('main-kill'); } },
      { say: 'It was Ana’s. Ana is the killer.', lead: 1000, hold: 3300, show(s) { s.table('main-point', { fresh: false }); } },
      { say: 'Cleo and Dov named the killer: three points each. {ben} Ben blamed an innocent: minus one.', show(s) { s.table('main-scores'); s.ring('table', bill(2), { pad: 0 }); s.ring('table', bill(3), { pad: 0 }); }, on: { ben(s) { s.ring('table', bill(1), { pad: 0 }); } } },
      { say: 'Two people blamed Ana, so no points. And the lie about Dov’s trap got Dov blamed: minus one.', show(s) { s.look('table', bill(0), { zoom: 1.5 }); } },
    ] },
    { title: 'Can you buy silence?', card: 1350, kicker: 'Example', beats: [
      { say: 'The same night, but now Ana makes a deal.', show(s) { s.people({ seats: [0, 2] }); } },
      { by: 'Ana', say: 'Cleo, keep my trap quiet. I’ll help you tomorrow.' },
      { by: 'Cleo', say: 'My lips are sealed.' },
      { say: 'But the vote is secret. Cleo blames Ana anyway, {three} and takes three points.', hold: 5900, async show(s) { s.clear(); s.phone(2, 'deal-vote'); face(s, 2, 'sly'); await s.wait(1000); await s.tap(2, '.vote .pick', { n: 0 }); await s.wait(300); await s.tap(2, '.go'); s.phone(2, 'deal-cleo-votes'); }, on: { async three(s) { await s.wait(500); s.clear(); s.hide(); s.table('deal-scores'); s.ring('table', bill(2), { pad: 0 }); } } },
      { say: 'Only one person blamed Ana, so Ana still gets two.', show(s) { s.ring('table', bill(0), { pad: 0 }); } },
      { say: 'Blamed by nobody, it would have been five.', show(s) { s.hide(); s.put('ana', s.A.innocent(0, { color: s.players[0].color }), { x: 480, y: 500, w: 660, from: 'left' }); s.put('pay', pay(s, 'If you did it', [['Nobody blames you', '5'], ['One person does', '2'], ['Two or more do', '0']]), { x: 1330, y: 490, from: 'right' }); hit(0); } },
    ] },
    { title: 'What if every trap misses?', card: 1350, kicker: 'Example', beats: [
      { say: 'You can also vote that nobody did it.', show(s) { s.phone(2, 'miss-vote'); face(s, 2, 'calm'); s.ring(2, '.vote .pick', { n: 3, pad: 3 }); s.put('tomb', s.A.tombstone(), { x: 1520, y: 440, w: 460, from: 'up' }); s.put('tl', 'Nobody did it', { x: 1520, y: 760 }); } },
      { say: 'That is right when all four traps miss. {three} It is worth three points.', hold: 5400, async show(s) { s.clear(); s.hide(); s.table('miss-trap4'); }, on: { async three(s) { s.table('miss-scores'); s.ring('table', bill(2), { pad: 0 }); s.ring('table', bill(3), { pad: 0 }); } } },
    ] },
    { title: 'Who gets the mansion?', card: 1350, beats: [
      { say: 'The third night is the last: Uncle Reggie, for double points.', async show(s) { s.table('night3-portrait'); await s.wait(1800); s.ring('table', { x: 612, y: TOP + 578, w: 760, h: 86 }, { pad: 0 }); } },
      { say: 'Ana has two points. {gets} Tonight Ana gets him, and nobody notices.', hold: 4900, show(s) { s.ring('table', { x: 20, y: TOP + 732, w: 340, h: 108 }, { pad: 0 }); }, on: { gets(s) { s.table('night3-point'); } } },
      { say: 'Five points, doubled, make ten. {end} Ana has the most, and gets the mansion.', hold: 6000, show(s) { s.table('night3-scores'); s.look('table', bill(0), { zoom: 1.5 }); }, on: { end(s) { s.look('table'); s.table('final'); } } },
    ] },
    { title: 'Remember three things', card: 1350, beats: [
      { say: 'One: same room, same hour, first trap. That is the killer.', show(s) { s.list('Remember three things', ['Same room, same hour, first trap: that is the killer.']); s.sound('pop'); } },
      { say: 'Two: a red thread means somebody is lying.', show(s) { s.list('Remember three things', ['', 'A red thread means somebody is lying.']); s.sound('pop'); } },
      { say: 'Three: if it might be you, lie well.', show(s) { s.list('Remember three things', ['', '', 'If it might be you, lie well.']); s.sound('pop'); } },
      { say: 'Good night. And mind the piano!', hold: 3200, async show(s) { s.clear(); s.put('her', s.A.victim('reggie', { look: [0, -1] }), { x: 960, y: 560, w: 480 }); await s.wait(1500); s.put('pno', s.A.trap('piano', { state: 'sprung' }), { x: 960, y: 600, w: 800, from: 'drop', z: 3 }); s.sound('thud'); } },
    ] },
  ],
};
