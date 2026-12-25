// How to play My Hands Were Tied. Words, pictures and example rounds; see tools/video/GUIDE.md
const FOUNTAIN = 21, GOOSE = 1, VOLCANO = 10; // the three questions of this election
const GRAVY = 0, TEA = 1, KNIGHT = 0, DEPORT = 1, TICKETS = 1;
const man = (s, seat, o = {}) => s.A.candidate({ seat, color: s.players[seat].color, shape: s.players[seat].shape, mood: 'calm', ...o });
const print = (s, issue, side) => s.A.issuePrint({ issue, side });
const cross = (s) => { const e = s.svg('<path d="M8 8L92 92M92 8L8 92" stroke="#C22A20" stroke-width="7" fill="none" stroke-linecap="round" vector-effect="none"/>', '0 0 100 100'); e.setAttribute('preserveAspectRatio', 'none'); e.setAttribute('class', 'no'); return e; };
// A picture with a few words under it: a promise, or a law
const card = (s, id, issue, side, words, o = {}) => s.put(id, s.h('div.mt-card', { class: o.cls || '' }, o.top && s.h('small', o.top), print(s, issue, side), s.h('b', words), o.no && cross(s)), { w: 380, ...o });
const tag = (s, id, text, cls, at) => s.put(id, s.h('div.mt-tag', { class: cls || '' }, text), { over: true, z: 5, ...at });
// One line beside a phone: picture, words, coin
const row = (s, id, issue, side, small, words, o = {}) => s.put(id, s.h('div.mt-row', { class: o.cls || '' }, s.h('div.pic', print(s, issue, side)), s.h('span', small && s.h('small', small), words), o.coin && s.h('div.c', s.A.coin({ value: o.coin }))), { w: 600, over: true, from: o.x > 960 ? 'right' : 'left', ...o });
const who = (s, id, seat, look, at) => s.put(id, s.h('div.mt-who', man(s, seat, look), s.h('b', s.token(s.players[seat], 28), s.names[seat])), { w: 260, ...at });
const coins = async (s, id, from, to, n) => { for (let i = 0; i < n; i++) { const k = `${id}${i}`; s.put(k, s.A.coin({}), { x: from[0], y: from[1], w: 84, over: true, z: 9 }); s.move(k, { x: to[0] + (i - (n - 1) / 2) * 74, y: to[1], ms: 620 }); s.sound('pop'); await s.wait(170); } };
const px = (x, y, w, h) => ({ x, y: y + 52, w, h }); // the table's stage begins under its top bar

// The mayor's envelope, large, beside the phone
const env = (s, type, words) => { s.put('e', s.A.envelope({ state: 'open', slip: type }), { x: 1480, y: 480, w: 500, over: true }); s.put('et', s.h('div.mt-tag.huge', words), { x: 1480, y: 740, over: true }); };
const shut = (s) => { s.drop('e', true); s.drop('et', true); };
// Coins for somebody, on the edge of their poster. Only when the table is alone on the screen
const pay = (s, seat, text) => s.put('pay' + seat, s.h('div.mt-pay', s.A.coin({}), text), { x: 256 + (186 + 357 * seat) * 0.978, y: 618, over: true, z: 6 });

export default {
  theme: { font: "Rockwell,'American Typewriter',Georgia,serif", bg: '#1F4E79', ink: '#FBF1D9', accent: '#F2B632', dark: '#22294A' },
  backdrop: (s) => s.A.town({ front: 'square' }),
  avatar: (seat, s) => man(s, seat, { mood: ['sly', 'talk', 'grin', 'calm'][seat] }),
  chapters: [
    { title: 'The aim', beats: [
      { say: 'This is My Hands Were Tied. {town} You all want to run this silly town.', show(s) { s.cover(); }, on: { town(s) { s.drop('cover'); s.put('town', s.A.town({ front: 'crowd' }), { x: 960, y: 510, w: 1490, from: 'up' }); } } },
      { say: 'Promise the voters anything. {win} Become mayor. {break} Then break your word, with an innocent face.', show(s) { s.clear(); card(s, 'p', GOOSE, KNIGHT, 'I promise!', { x: 400, y: 500, w: 440, rotate: -2, from: 'drop' }); },
        on: { win(s) { s.put('m', man(s, 0, { pose: 'wave', mood: 'proud', mayor: true }), { x: 960, y: 510, w: 480, from: 'up' }); s.sound('good'); }, break(s) { card(s, 'q', GOOSE, KNIGHT, 'I promise!', { x: 1520, y: 500, w: 440, rotate: 3, no: true, from: 'drop' }); s.put('m', man(s, 0, { pose: 'shrug', mood: 'worry', mayor: true }), { x: 960, y: 510, w: 480, from: 'fade' }); s.sound('thud'); } } },
      { say: 'You earn coins when the town does what you secretly want. {end} After four elections, the most coins wins.', async show(s) { s.clear(); s.put('purse', s.A.purse({ color: s.players[0].color, shape: 'circle', open: true }), { x: 960, y: 640, w: 430 }); await s.wait(500); await coins(s, 'c', [960, 130], [960, 420], 5); },
        on: { end(s) { s.clear(); s.put('st', s.A.statue({ seat: 0, shape: 'circle', name: 'Ana', text: 'Most coins' }), { x: 960, y: 510, w: 430, from: 'up' }); [1, 2, 3].forEach((p, i) => who(s, 'w' + p, p, { mood: ['sad', 'worry', 'grin'][i] }, { x: [330, 620, 1400][i], y: 690, w: 230 })); s.sound('good'); } } },
    ] },
    { title: 'Three questions, three secret wishes', card: 1300, beats: [
      { say: 'Each election, the Mac asks three questions. Should the fountain run on gravy, or tea?', async show(s) { s.table('sign-fountain'); s.look('table', px(320, 130, 800, 420), { zoom: 1.6 }); } },
      { say: 'Knight the goose, or deport it? {v} Put a lid on the volcano, or sell tickets?', hold: 4600, show(s) { s.table('sign-goose'); }, on: { v(s) { s.table('sign-volcano'); } } },
      { say: 'Your phone secretly shows the answers you want. {tea} Ana wants tea, {goose} and the goose deported.', show(s) { s.hide(); s.phone(0, 'promise-open'); who(s, 'ana', 0, {}, { x: 430, y: 520, w: 330 }); }, on: {
        tea(s) { s.ring(0, '.mh-want', { n: 0 }); row(s, 'a', FOUNTAIN, TEA, 'Secret wish', 'Tea', { coin: 2, x: 1480, y: 330 }); }, goose(s) { s.ring(0, '.mh-want', { n: 1 }); row(s, 'b', GOOSE, DEPORT, 'Secret wish', 'Deport it', { coin: 3, x: 1480, y: 560 }); } } },
      { say: 'If your answer becomes law, {pay} you are paid, {any} whoever is mayor.', hold: 5200, show(s) { s.clear(); s.hide(); card(s, 'law', FOUNTAIN, TEA, 'Tea', { top: 'LAW', cls: 'law', x: 960, y: 330, w: 400, from: 'drop' }); who(s, 'w0', 0, {}, { x: 330, y: 680 }); who(s, 'w1', 1, {}, { x: 750, y: 760, w: 210 }); who(s, 'w3', 3, {}, { x: 1170, y: 760, w: 210 }); who(s, 'w2', 2, {}, { x: 1590, y: 680 }); },
        on: { async pay(s) { await Promise.all([coins(s, 'a', [960, 330], [330, 420], 2), coins(s, 'b', [960, 330], [1590, 420], 3)]); }, any(s) { tag(s, 'ta', 'Wanted tea: 2 coins', 'good', { x: 330, y: 330 }); tag(s, 'tb', 'Wanted tea: 3 coins', 'good', { x: 1590, y: 330 }); } } },
    ] },
    { title: 'First, promise and vote', kicker: 'One election', card: 1300, beats: [
      { say: 'Now promise one answer to each question, true or not.', show(s) { s.phone(0, 'promise-open'); who(s, 'ana', 0, { mood: 'sly' }, { x: 430, y: 520, w: 330, from: 'left' }); s.ring(0, '.mh-issue', { n: 0, pad: 9 }); } },
      { say: 'Ana promises tea, and means it. {lie} And promises to knight the goose. That is a lie.', hold: 6700, async show(s) { await s.tap(0, '.mh-side', { n: 1 }); row(s, 'a', FOUNTAIN, TEA, 'The truth', 'Tea', { cls: 'good', x: 1480, y: 330 }); },
        on: { async lie(s) { await s.tap(0, '.mh-side', { n: 2 }); row(s, 'b', GOOSE, KNIGHT, 'A lie', 'Knight it', { cls: 'bad', x: 1480, y: 560 }); s.sound('bad'); await s.wait(1000); await s.tap(0, '.mh-side', { n: 5 }); await s.tap(0, 'text=Print my poster'); } } },
      { say: 'The Mac shows every promise. Now beg, flatter and bargain!', hold: 4300, show(s) { s.clear(); s.hide(); s.table('posters'); } },
      { by: 'Ben', say: 'Who will knight my goose? They get my vote.', show(s) { s.hide(); s.people(); s.put('goose', s.A.goose({ pose: 'stand' }), { x: 960, y: 790, w: 190 }); } },
      { by: 'Ana', say: 'I will, Ben. Look at this face.' },
      { say: 'Then vote in secret, for anyone but yourself. {ana} Ben wants that goose knighted, and believes Ana.', hold: 6200, show(s) { s.clear(); s.phone(1, 'vote-open'); who(s, 'ben', 1, { mood: 'grin' }, { x: 430, y: 520, w: 330 }); }, on: { async ana(s) { row(s, 'w', GOOSE, KNIGHT, 'Ben’s secret wish', 'Knight it', { coin: 3, x: 1480, y: 330 }); s.ring(1, '.mh-line.good', { n: 0, pad: 11 }); await s.wait(1300); await s.tap(1, '.mh-cand', { n: 0 }); await s.tap(1, 'text=Vote for Ana'); } } },
      { say: 'Each vote counts three points. Each heart, the town’s trust in you, counts one.', show(s) { s.clear(); s.hide(); s.table('count-ballots', { fresh: true }); s.look('table', px(0, 180, 500, 490), { zoom: 1.75 }); s.table('count-points'); } },
      { say: 'For Ana, six and three make nine. {may} Mayor Ana! {won} That pays Ana two coins, {back} and their voters one each.', hold: 7600, show(s) { s.sum([{ t: 6, note: '2 votes' }, '+', { t: 3, note: '3 hearts' }, '=', { t: 9, good: true, note: 'points' }], { at: 'center', y: 622, step: 270 }); }, on: { may(s) { s.clear(); s.look('table'); s.table('count-ana-mayor'); }, won(s) { s.ring('table', { x: 32, y: 213, w: 305, h: 54 }, { pad: 6 }); }, back(s) { s.ring('table', { x: 388, y: 213, w: 655, h: 54 }, { pad: 6 }); } } },
    ] },
    { title: 'Then, three envelopes', kicker: 'One election', card: 1300, beats: [
      { say: 'The mayor secretly opens one envelope for each {alone} promise.', show(s) { s.table('govern-ana-envelopes'); s.phone(0, 'govern-ana-envelopes'); }, on: { alone(s) { s.hide('table'); } } },
      { say: 'Fountain: blank. Ana may choose freely, {keep} and keeps this promise.', hold: 4600, async show(s) { who(s, 'ana', 0, { mood: 'calm', mayor: true }, { x: 430, y: 520, w: 330 }); await s.wait(100); await s.tap(0, '.mh-letter'); env(s, 'blank', 'Do what you like'); }, on: { async keep(s) { await s.tap(0, 'text=Keep my word'); } } },
      { say: 'Volcano: Red Tape. Silly paperwork, so this promise must be broken.', hold: 4800, async show(s) { shut(s); await s.tap(0, '.mh-tabs button', { n: 2, travel: 380 }); await s.tap(0, '.mh-letter', { travel: 300 }); env(s, 'tape', 'Must be broken'); } },
      { say: 'Goose: a bribe! Five coins, if Ana breaks this promise and lies that it was Red Tape.', async show(s) { shut(s); await s.tap(0, '.mh-tabs button', { n: 1, travel: 380 }); await s.tap(0, '.mh-letter', { travel: 300 }); env(s, 'bribe', '5 coins for a lie'); } },
      { say: 'Confessing costs one heart, and pays no bribe. {lie} Ana prefers to lie.', hold: 5200, show(s) { s.ring(0, '.mh-choice', { n: 1, pad: 6 }); s.put('et', s.h('div.mt-tag.huge', 'Confess: lose 1 heart'), { x: 1480, y: 740, over: true }); }, on: { async lie(s) { document.querySelectorAll('.ring').forEach((e) => e.remove()); s.put('et', s.h('div.mt-tag.huge', '5 coins for a lie'), { x: 1480, y: 740, over: true }); who(s, 'ana', 0, { mood: 'sly', mayor: true }, { x: 430, y: 520, w: 330, from: 'fade' }); await s.tap(0, '.mh-choice', { n: 2 }); } } },
      { say: 'Then the town finds out. Promise kept: Ana gains a heart. {law} Whoever wanted tea is paid.', hold: 7000, async show(s) { s.clear(); s.hide(); s.table('fountain-promise'); await s.wait(900); s.table('fountain-kept'); }, on: { async law(s) { s.table('fountain-law-tea'); await s.wait(1300); pay(s, 0, '+2'); pay(s, 2, '+3'); s.sound('good'); } } },
      { say: 'Goose: promise broken!', hold: 2900, async show(s) { s.clear(); s.table('goose-promise'); await s.wait(500); s.table('goose-broken'); } },
      { by: 'Ana', say: 'My hands were tied! By goose regulations!', hold: 3800, async show(s) { s.table('goose-excuse-open'); await s.wait(300); s.table('goose-excuse-phrase'); } },
      { say: 'The others choose in secret. {b} Believe Ana, and it stays shut. {i} Inquire, and it is opened.', hold: 6400, show(s) { s.hide(); s.phone(1, 'goose-verdict-open'); }, on: {
        b(s) { s.put('b', s.h('div.mt-card', s.A.icon({ name: 'believe' }), s.h('b', 'It stays shut')), { x: 1420, y: 430, w: 380, over: true, from: 'right' }); }, async i(s) { s.put('i', s.h('div.mt-card', s.A.icon({ name: 'inquire' }), s.h('b', 'Open it!')), { x: 500, y: 430, w: 380, over: true, from: 'left' }); await s.wait(900); await s.tap(1, '.mh-verdict', { n: 1 }); } } },
      { say: 'All three believe. {seal} It stays shut, and Ana secretly gets the bribe.', hold: 6000, show(s) { s.clear(); s.hide(); s.table('goose-paddles-all-believe'); }, on: { async seal(s) { s.table('goose-sealed'); await s.wait(1900); pay(s, 0, '+5'); s.sound('good'); } } },
      { say: 'When a promise is broken, {other} the other answer becomes law. {bye} Goodbye, goose.', hold: 6000, show(s) { s.clear(); s.hide(); card(s, 'x', GOOSE, KNIGHT, 'Knight it', { top: 'Promise', x: 560, y: 500, w: 500, no: true }); }, on: { other(s) { s.put('ar', s.svg('<path d="M6 26H70V8L114 40 70 72V54H6Z" fill="#F2B632" stroke="#22294A" stroke-width="5" stroke-linejoin="round"/>', '0 0 120 80'), { x: 960, y: 500, w: 200 }); card(s, 'y', GOOSE, DEPORT, 'Deport it', { top: 'LAW', cls: 'law', x: 1360, y: 500, w: 500, from: 'right' }); s.sound('thud'); }, bye(s) { s.clear(); s.table('goose-law-deported', { fresh: true }); } } },
      { say: 'Three coins for the law, plus the bribe of five. That lie paid eight.', show(s) { s.hide(); s.clear(); card(s, 'y', GOOSE, DEPORT, 'Ana’s wish', { top: 'LAW', cls: 'law', x: 420, y: 400, w: 400 }); who(s, 'ana', 0, { pose: 'wave', mood: 'grin', mayor: true }, { x: 960, y: 420, w: 400 }); s.put('br', s.A.slip({ type: 'bribe' }), { x: 1500, y: 400, w: 380 }); s.sum([{ t: 3, note: 'the law' }, '+', { t: 5, note: 'the bribe' }, '=', { t: 8, good: true, note: 'coins' }], { step: 850 }); } },
    ] },
    { title: 'What if somebody inquires?', kicker: 'Example', card: 1300, beats: [
      { say: 'Same goose, same excuse. But this time, Dov has doubts.', hold: 4000, async show(s) { s.table('goose-verdict-open'); s.phone(3, 'goose-verdict-open'); await s.wait(1500); await s.tap(3, '.mh-verdict', { n: 1 }); await s.tap(3, 'text=Seal: INQUIRE'); } },
      { by: 'Dov', say: 'Open that envelope!', lead: 1500, show(s) { s.hide(3); s.table('replay-goose-paddles'); } },
      { say: 'One Inquire is enough. A bribe! Ana lied.', hold: 5000, show(s) { s.table('replay-goose-opened-bribe'); } },
      { say: 'Dov earns two coins. {ana} Ana gets no bribe, and loses two hearts.', show(s) { s.ring('table', px(1128, 531, 246, 62), { pad: 4 }); }, on: { ana(s) { s.ring('table', px(148, 636, 206, 36), { pad: 6 }); } } },
    ] },
    { title: 'What if the mayor tells the truth?', kicker: 'Example', card: 1300, beats: [
      { by: 'Ana', say: 'The volcano? That really was Red Tape!', lead: 1300, hold: 4600, async show(s) { s.table('volcano-broken'); await s.wait(1500); s.table('volcano-excuse-open'); await s.wait(200); s.table('volcano-excuse-phrase'); } },
      { say: 'True? The three envelopes came from this bag. Two Red Tapes, three bribes, one blank.', show(s) { s.table('volcano-verdict-open'); s.look('table', px(1148, 27, 284, 226), { zoom: 3.6 }); } },
      { by: 'Cleo', say: 'Of course it was, Ana. Inquire!', hold: 3300, show(s) { s.look('table'); s.table('volcano-paddles'); } },
      { say: 'Oh dear. It was true! {pay} Cleo pays Ana three coins, and Ana gains a heart.', hold: 6600, show(s) { s.table('volcano-opened-red-tape'); }, on: { async pay(s) { await s.wait(500); s.look('table', px(0, 440, 1150, 400), { zoom: 1.24 }); } } },
    ] },
    { title: 'Who gets the statue?', kicker: 'The end', card: 1300, beats: [
      { say: 'After four elections, guess who got away with the most lies, for three coins.', hold: 5000, async show(s) { s.table('memoirs-guess-open'); s.phone(3, 'memoirs-guess-open'); await s.wait(2300); await s.tap(3, '.mh-guess', { n: 0 }); await s.tap(3, 'text=Seal: Ana'); } },
      { say: 'Then every sealed envelope is opened.', hold: 5200, async show(s) { s.hide(); s.table('memoirs-slip-fountain-nothing'); await s.wait(1900); s.table('memoirs-slip-goose-lie'); } },
      { by: 'Ben', say: 'A bribe? For my goose?', hold: 2400 },
      { say: 'Last, every heart is one coin, {pen} and never being mayor pays four.', hold: 4400, show(s) { s.table('purses-hearts', { fresh: true }); s.look('table', px(118, 100, 1200, 560), { zoom: 1.2 }); s.ring('table', px(128, 403, 1180, 32), { pad: 4 }); }, on: { pen(s) { s.ring('table', px(1032, 364, 274, 32), { pad: 4 }); } } },
      { say: 'Most coins wins. Ana gets the statue!', hold: 4100, show(s) { s.look('table'); s.table('statue'); } },
    ] },
    { title: 'Remember three things', card: 1200, beats: [
      { say: 'One. The laws you want pay you, whoever is mayor.', show(s) { s.list('Remember three things', ['The laws you want pay you, whoever is mayor.']); s.sound('pop'); } },
      { say: 'Two. Break a promise, and the other answer becomes law.', show(s) { s.list('Remember three things', ['', 'Break a promise, and the other answer becomes law.']); s.sound('pop'); } },
      { say: 'Three. Catching a lie earns two. Doubting the truth costs three.', show(s) { s.list('Remember three things', ['', '', 'Catch a lie: earn 2 coins. Doubt the truth: pay 3.']); s.sound('pop'); } },
      { say: 'Good luck, candidates. And be kind to the goose.', hold: 3600, show(s) { s.clear(); s.put('goose', s.A.goose({ pose: 'honk' }), { x: 960, y: 510, w: 800, from: 'up' }); s.sound('end'); } },
    ] },
  ],
};
