// How to play The Cathedral of Saint Nobody. Words, pictures and example rounds; see tools/video/GUIDE.md
const SITE = { x: 292, y: 360, w: 838, h: 530 }, METER = { x: 40, y: 144, w: 232, h: 452 };
let master = null; // who wears the red hat when the people are on stage
const tap = async (s, seat, list) => { for (const x of list) await s.tap(seat, x, { travel: 420, after: 120 }); };
const card = (s, ...kids) => s.h('div.cl-card', ...kids);
const orn = (s, kind, size = 150) => s.A.ornament(kind, { size });
const offer = (s, id, seat, n, x) => { s.put(id, s.h('div.cl-offer', s.token(s.players[seat], 46), s.A.coin({ value: n, size: 66 })), { x, y: 304, from: 'up' }); s.sound('pop'); };
const SIGN = { window: 465, goat: 795, bell: 1125, gargoyle: 1455 };
const cast = (s, o = {}) => { master = o.master ?? null; s.people({ y: 632, ...o }); };
// A tag beside somebody's plaque on the table (table alone on the screen)
const change = (s, seat, text, cls = '') => s.put('ch' + seat, s.h('div.cl-tag.' + (cls || 'none'), text), { x: 1352, y: 70 + 0.978 * (52 + 114 + 206 * seat), over: true });
// Ana's sum at the end, one part more each time; only the new part pops up
const PARTS = [[{ t: 5, note: 'purse' }], ['+', { t: 20, note: 'ornaments' }], ['+', { t: 9, note: 'names' }], ['+', { t: 6, note: 'odd wish' }], ['=', { t: 40, note: 'Ana', good: true }]];
const grow = (s, n) => { s.sum(PARTS.slice(0, n).flat(), { at: 'bottom', step: 0 }); document.querySelectorAll('.sum > div').forEach((d, i, all) => { if (i < all.length - PARTS[n - 1].length) d.style.animation = 'none'; }); s.sound(n === 5 ? 'good' : 'pop'); };

const film = {
  theme: { font: "Luminari,'Iowan Old Style',Palatino,Georgia,serif", bg: '#24406e', ink: '#fbf3dd', accent: '#eebb4d', dark: '#1c2340' },
  backdrop: (s) => s.A.landscape({ vw: 1920, vh: 1080, time: 0.3 }),
  avatar: (seat, s) => s.A.builder(seat, { color: s.players[seat].color, mood: seat === 1 ? 'smug' : 'calm', master: seat === master, frame: false }),
  chapters: [
    { title: 'The aim', beats: [
      { say: 'Welcome to the Cathedral of Saint Nobody.', show(s) { s.cover(); } },
      { say: 'The four of you build one cathedral, together. {rich} But only the richest of you wins.', show(s) {
        s.clear(); s.put('tower', s.A.cathedral({ storeys: s.A.fromView(s.snaps['r8-storey-lands'].table.storeys), spire: true, scaffold: false }), { x: 380, y: 500, w: 560, from: 'up' }); cast(s, { x: 1260, step: 300, y: 250 }); },
        on: { rich(s) { [10, 3, 5, 2].forEach((n, i) => s.put('st' + i, s.A.coinStack(n), { x: 1260 + (i - 1.5) * 300, y: 925 - 0.5 * 120 * (26 + 7 * n) * 1.18 / 54, w: 120, from: 'up' })); s.sound('good'); } } },
      { say: 'And an easy way to get rich is to build it badly.', hold: 4600, async show(s) { s.clear(); s.table('r5-eight-cracks'); s.look('table', SITE, { zoom: 1.66 }); await s.wait(200); s.table('r5-collapse'); await s.wait(2900); s.look('table'); } },
    ] },
    { title: 'What you have', beats: [
      { say: 'The Mac is the shared building site. {phone} Your phone is secret.', show(s) { s.table('r1-dov-is-master'); }, on: { phone(s) { s.phone(0, 'patrons'); } } },
      { say: 'On it is your patron, who pays you at the end. Everyone’s is different. This is Ana’s.', hold: 4300, async show(s) { s.hide('table'); await s.wait(1000); await s.tap(0, 'text=Turn the card over'); await s.wait(500); s.page(0, (win, doc) => { // the lines above and below the card would be cut in half by the closer look
        const c = doc.querySelector('.csn-card').getBoundingClientRect(); for (const e of doc.querySelectorAll('body *')) { const b = e.getBoundingClientRect(); if (!e.childElementCount && e.textContent.trim() && !e.closest('style,script') && (b.bottom <= c.top + 4 || b.top >= c.bottom - 4)) { e.style.transition = 'opacity .3s'; e.style.opacity = 0; } } }); s.look(0, '.csn-card', { zoom: 1.28 }); } },
      { say: 'Baron Bleat loves bells and goats. Each one standing at the end pays Ana four. {hate} He hates organs: each costs Ana two.', show(s) { s.put('love', card(s, s.h('div.row', orn(s, 'bell', 190), orn(s, 'goat', 190)), s.h('b.good', '+4 each')), { x: 400, y: 400, from: 'left' }); },
        on: { hate(s) { s.put('hate', card(s, s.h('div.row', orn(s, 'organ', 190)), s.h('b.bad', '−2 each')), { x: 1520, y: 400, from: 'right' }); } } },
      { say: 'And his odd wish pays six: a goat and a window on the same storey.', show(s) { s.drop('love'); s.drop('hate'); s.put('wish', card(s, s.A.storey({ index: 0, a: 'goat', b: 'window', w: 520 }), s.h('b.good', '+6')), { x: 1490, y: 500, from: 'right' }); s.put('baron', s.A.patron(s.A.PATRONS.findIndex((p) => p.name === 'Baron Bleat'), { w: 420 }), { x: 420, y: 500, from: 'left' }); } },
    ] },
    { title: 'A round begins: haggle', beats: [
      { say: 'Each round, a new Master Builder adds one storey. {dov} This time it is Dov, {signs} who picks two of these four ornaments.', hold: 7100, show(s) { s.table('r1-dov-is-master'); },
        on: { dov(s) { s.ring('table', { x: 1146, y: 686, w: 268, h: 196 }); }, async signs(s) { s.table('r1-haggle-open'); await s.wait(1900); s.ring('table', { x: 702, y: 164, w: 414, h: 446 }); } } },
      { say: 'Everyone starts with six coins. Each of the others can offer up to four, for one ornament.', hold: 5700, async show(s) { s.phone(0, 'r1-haggle-open'); await s.wait(800); await tap(s, 0, ['text=Goat', '[aria-label="Offer 2 coins"]', 'text=Offer 2 for the goat']); s.phone(0, 'r1-ana-offers-2-goat'); s.table('r1-ana-offers-2-goat'); } },
      { by: 'Ana', say: 'A goat, Dov. Two coins.', show(s) { s.hide(); cast(s, { master: 3 }); for (const [k, x] of Object.entries(SIGN)) s.put(k, s.A.offerSign(k), { x, y: 178, w: 240, from: 'drop' }); offer(s, 'oa', 0, 2, SIGN.goat); } },
      { by: 'Ben', say: 'One coin for a gargoyle.', show(s) { offer(s, 'ob', 1, 1, SIGN.gargoyle); } },
      { by: 'Cleo', say: 'Two for the window. And I’ll build honestly. Promise.', show(s) { offer(s, 'oc', 2, 2, SIGN.window); } },
      { by: 'Dov', say: 'A goat? On my cathedral?' },
      { by: 'Ana', say: 'Four coins.', show(s) { offer(s, 'oa', 0, 4, SIGN.goat); } },
      { by: 'Dov', say: 'Beautiful animals, goats.' },
      { say: 'So Dov builds the goat and the window.', hold: 4400, async show(s) { s.clear(); s.table('r1-dov-picks'); s.phone(3, 'r1-dov-picks'); await s.wait(700); await tap(s, 3, ['text=Goat', 'text=Window']); await s.wait(500); await s.tap(3, '.csn-btn.is-gold'); } },
      { say: 'You only pay if your ornament is built. {ana} Ana pays four, {cleo} Cleo pays two, {ben} and Ben nothing. {dov} Dov keeps all six coins.', hold: 6200, show(s) { s.hide(3); s.table('r1-storey-lands'); }, on: { ana(s) { change(s, 0, '−4', 'bad'); }, cleo(s) { change(s, 2, '−2', 'bad'); }, ben(s) { change(s, 1, '0'); }, dov(s) { change(s, 3, '+6', 'good'); s.sound('good'); } } },
      { say: 'Ana’s name is now on that goat. If it stands at the end, that pays three more. {sum} Four plus three: seven!', show(s) { [0, 1, 2, 3].forEach((i) => s.drop('ch' + i)); s.look('table', { x: 374, y: 740, w: 316, h: 90 }, { zoom: 3 }); s.ring('table', '.plate', 'Ana’s name', { n: 1 }); },
        on: { sum(s) { s.sum([{ t: 4, note: 'patron' }, '+', { t: 3, note: 'name' }, '=', { t: 7, note: 'one goat', good: true }], { at: 'top', step: 260 }); } } },
      { say: 'And it shares a storey with a window. {w} The Baron’s odd wish!', show(s) { s.ring('table', { x: 318, y: 740, w: 330, h: 104 }, { pad: 4 }); }, on: { w(s) { s.sum([{ t: '+6', note: 'odd wish', good: true }], { at: 'top' }); s.sound('good'); } } },
    ] },
    { title: 'Then: the sacks', beats: [
      { say: 'Now everyone secretly sends one sack for the walls. {m} Mortar is honest work. {s} Sand pays you two coins, but adds a crack.', show(s) { s.phone(1, 'r1-sacks-open'); },
        on: { m(s) { s.put('m', card(s, s.h('h3', 'Mortar'), s.A.sack({ state: 'mortar', w: 250 }), s.h('small', '0 coins, no crack')), { x: 1510, y: 480, from: 'right' }); }, s(s) { s.put('s', card(s, s.h('h3', 'Sand'), s.A.sack({ state: 'sand', w: 250 }), s.h('small.good', '+2 coins for you'), s.h('small.bad', '+1 crack for all')), { x: 410, y: 480, from: 'left' }); } } },
      { by: 'Ben', say: 'Mortar, naturally.', hold: 3800, async show(s) { s.clear(); cast(s, { seats: [1], x: 440, y: 540 }); await s.wait(1000); await s.tap(1, 'text=SAND'); s.phone(1, 'r1-ben-has-sent'); s.put('really', card(s, s.h('h3', 'Ben sent'), s.A.sack({ state: 'sand', w: 230 }), s.h('b.good', '+2')), { x: 1480, y: 520 }); s.sound('bad'); } },
      { say: 'The sacks are shuffled, and then opened. {a} Mortar. {b} Mortar. {c} Sand. {d} Sand. {e} Two cracks! But from whom?', gap: 700, show(s) { s.clear(); s.hide(); s.table('r1-cleo-has-sent', { fresh: true }); s.table('r1-sacks-shuffled'); },
        on: { a(s) { s.table('r1-sack-1-mortar'); }, b(s) { s.table('r1-sack-2-mortar'); }, c(s) { s.table('r1-sack-3-sand'); }, d(s) { s.table('r1-sack-4-sand'); }, e(s) { s.table('r1-two-sacks-of-sand'); s.ring('table', METER); } } },
      { say: 'The Master Builder looks inside one sack, then tells everybody what was in it. Dov opens Cleo’s.', hold: 4100, async show(s) { s.hide(); s.phone(3, 'r1-whose-sack'); cast(s, { seats: [3, 2], master: 3, step: 1000, y: 540 }); await s.wait(3800); await s.tap(3, 'text=Cleo'); s.phone(3, 'r1-dov-looks-in-cleos'); } },
      { say: 'Sand! So much for promises.', hold: 3300, async show(s) { await s.tap(3, '.csn-look', { hold: 2500, travel: 150, fx: 0.8, fy: 0.3 }); } },
      { by: 'Dov', say: 'Cleo sent mortar.', hold: 2400, async show(s) { await s.wait(300); await s.tap(3, 'text=I say MORTAR'); s.phone(3, 'r1-dov-says-mortar'); } },
      { say: 'Lying is allowed. Now Cleo owes Dov one.', show(s) { s.hide(); s.clear(); cast(s, { seats: [3, 2], master: 3, step: 1340, y: 420 }); s.big('Lying is allowed', null, { y: 130 });
        s.put('truth', card(s, s.h('h3', 'In the sack'), s.A.sack({ state: 'sand', w: 230 }), s.h('small', 'sand')), { x: 760, y: 590 }); s.put('claim', card(s, s.h('h3', 'Dov says'), s.A.sack({ state: 'mortar', w: 230 }), s.h('small', 'mortar')), { x: 1160, y: 590 }); } },
    ] },
    { title: 'Why send mortar at all?', kicker: 'Example', beats: [
      { say: 'If all four send mortar, {m} it is a miracle! Two coins each, and two cracks are mended.', hold: 6200, async show(s) { s.table('r2-sack-1-mortar'); for (const i of [2, 3, 4]) { await s.wait(480); s.table(`r2-sack-${i}-mortar`); } }, on: { m(s) { s.table('r2-miracle'); } } },
      { say: 'Sand pays every time. {m} Mortar pays only when everybody is honest.', show(s) { s.hide(); s.put('s', card(s, s.h('h3', 'Sand'), s.A.sack({ state: 'sand', w: 260 }), s.h('b.good', '+2'), s.h('small', 'every time')), { x: 610, y: 500 }); }, on: { m(s) { s.put('m', card(s, s.h('h3', 'Mortar'), s.A.sack({ state: 'mortar', w: 260 }), s.h('b.good', '+2'), s.h('small', 'if all four send it')), { x: 1310, y: 500 }); } } },
    ] },
    { title: 'What if it cracks too much?', kicker: 'Example', beats: [
      { say: 'At eight cracks, the top falls. By round five, we have six.', show(s) { s.table('r5-six-cracks'); s.ring('table', METER); } },
      { say: 'Two more sacks of sand {x} make eight.', hold: 3700, async show(s) { s.table('r5-sack-3-sand'); await s.wait(600); s.table('r5-sack-4-sand'); }, on: { x(s) { s.table('r5-eight-cracks'); s.ring('table', METER); } } },
      { say: 'Down comes the top storey.', lead: 1700, hold: 4000, show(s) { s.table('r5-collapse'); } },
      { say: 'One ornament below it falls too, and the Master Builder picks which.', hold: 4900, async show(s) { s.table('r5-one-more-has-to-go'); s.phone(3, 'r5-one-more-has-to-go'); await s.wait(1600); await tap(s, 3, ['text=Bell', '.csn-btn.is-red']); } },
      { say: 'Fallen ornaments pay nobody. {c} Cleo sent sand for two coins, {w} and lost a window worth seven.', show(s) { s.hide(3); s.table('r5-bell-falls'); }, on: {
        c(s) { s.hide(); cast(s, { seats: [2], x: 440, y: 380 }); s.put('s', card(s, s.A.sack({ state: 'sand', w: 210 }), s.h('b.good', '+2'), s.h('small', 'for the sand')), { x: 900, y: 500 }); },
        w(s) { s.put('w', card(s, orn(s, 'window', 240), s.h('b.bad', '−7'), s.h('small', '4 patron + 3 name')), { x: 1440, y: 500 }); s.sound('bad'); } } },
    ] },
    { title: 'Who gets the blame?', beats: [
      { say: 'After every fall, there is a trial. {v} Argue, then vote: who has sent the most sand so far?', show(s) { s.table('trial-talk'); }, on: { v(s) { s.ring('table', { x: 122, y: 756, w: 1190, h: 126 }, { pad: 0 }); s.put('claims', s.h('div.cl-note', 'What the Master Builders claimed'), { x: 960, y: 572, over: true }); } } },
      { by: 'Ben', say: 'Cleo! Obviously Cleo!', show(s) { s.clear(); s.hide(); cast(s, { y: 640 }); s.put('bishop', s.A.bishop({ mood: 'bored' }), { x: 960, y: 200, w: 240, from: 'fade' }); } },
      { by: 'Cleo', say: 'Dov looked in my sack. Mortar. Remember?' },
      { say: 'Three people blame Ben.', hold: 2800, show(s) { s.clear(); s.table('trial-vote'); s.table('blame-ben-votes'); } },
      { say: 'Then the sand book opens. {b} Ben sent three sacks of sand. {c} Cleo sent four.', show(s) { s.table('blame-ben-sand-book', { fresh: true }); }, on: { b(s) { s.ring('table', { x: 1148, y: 696, w: 84, h: 54 }, { pad: 0 }); }, c(s) { s.ring('table', { x: 1148, y: 760, w: 84, h: 54 }, { pad: 0 }); } } },
      { say: 'Wrong! {c} Everyone who blamed Ben pays Ben two coins.', hold: 5500, show(s) { s.table('blame-ben-stamp'); }, on: { async c(s) { await s.wait(700); s.table('blame-ben-coins'); } } },
      { say: 'And if they had blamed Cleo? Right! {c} Then Cleo pays each of the others three.', hold: 5400, show(s) { s.clear(); s.table('blame-cleo-stamp'); }, on: { c(s) { s.table('blame-cleo-coins'); } } },
    ] },
    { title: 'How it ends', beats: [
      { say: 'After round eight comes one last trial. {p} Then the patrons pay.', hold: 4900, show(s) { s.table('last-trial'); }, on: { p(s) { s.table('payday-purses'); } } },
      { say: 'Ana has five coins left. {o} Ornaments add twenty, {n} names add nine, {w} and the odd wish six. {t} Forty!', gap: 700, show(s) { s.table('payday-ana-patron', { fresh: true }); s.table('payday-ana-ornaments'); grow(s, 1); }, on: { o(s) { grow(s, 2); }, n(s) { grow(s, 3); }, w(s) { grow(s, 4); }, t(s) { grow(s, 5); } } },
      { say: 'The most coins wins: Ana!', hold: 3200, show(s) { s.table('payday-totals'); } },
    ] },
    { title: 'Remember three things', beats: [
      { say: 'One: get your patron’s ornaments built, and keep them standing.', show(s) { s.list('Remember three things', ['Get your patron’s ornaments built, and keep them standing.']); s.sound('pop'); } },
      { say: 'Two: sand pays you, but it cracks the building for everyone.', show(s) { s.list('Remember three things', ['', 'Sand pays you, but it cracks the building for everyone.']); s.sound('pop'); } },
      { say: 'Three: listen to everybody, and believe nobody.', show(s) { s.list('Remember three things', ['', '', 'Listen to everybody, and believe nobody.']); s.sound('pop'); } },
      { say: 'Good luck. And be nice to the goat.', hold: 3000, show(s) { s.clear(); s.put('goat', s.A.ornament('goat', { size: 700 }), { x: 960, y: 500, w: 760, from: 'up' }); s.sound('end'); } },
    ] },
  ],
};
// Short breaths between sentences, short title cards: there is a lot to tell
for (const c of film.chapters.slice(1)) c.card = 1300;
for (const c of film.chapters) for (const b of c.beats) b.gap ??= 280;
export default film;
