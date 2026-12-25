// How to play A Terrible Accident. Words, pictures and example nights; see tools/video/GUIDE.md
const who = (s, i, o = {}) => ({ seat: i, color: s.players[i].color, shape: s.players[i].shape, ...o });
const sq = (l) => 'ABCDEF'.indexOf(l[0]) + 6 * (l[1] - 1); // C3 -> 14, its number on the phone's map
const spot = (l) => ({ x: 96 + 132 * 'ABCDEF'.indexOf(l[0]), y: 190 + 112 * (l[1] - 1), w: 126, h: 112 }); // a warehouse on the table, for rings
const near = { x: 106, y: 330, w: 640, h: 280 }; // the camera on the middle of the harbour
const corner = { x: 220, y: 480, w: 670, h: 390 }; // and on its lower half
const facts = { x: 930, y: 560, w: 490, h: 310 }; // what the ledger on the right says
const house = (s, id, o, at) => s.put(id, s.A.warehouse({ blank: true, ...o }), { w: 290, ...at });
const P = { mid: [960, 500], left: [590, 500], right: [1330, 500], up: [960, 210], down: [960, 790] };
// A large paper beside a phone, for what is too small on it
const card = (s, id, side, cls, ...parts) => s.put(id, s.h('div.ata-l-card', { class: cls }, ...parts), { x: side === 'left' ? 425 : 1495, y: 490, w: 500, over: true, from: side });
const icon = (s, kind) => s.A.icon({ kind, w: 150 });
const boom = (s, id, x, y, w = 520) => { s.put(id, s.A.explosion({ seed: 5, hat: false }), { x, y, w, z: 5 }); s.sound('thud'); };
const ruin = (s, id, x, y, w = 290) => s.put(id, s.A.rubble({ hot: true, blank: true }), { x, y, w, from: 'fade' });
const tap = async (s, seat, list) => { for (const [x, o] of list) await s.tap(seat, x, { travel: 380, after: 80, ...o }); };
// The nine warehouses around Ben's guard, as they really stand on night 2
const nine = (s) => s.put('nine', s.h('div.ata-l-nine', ['D1', 'E1', 'F1', 'D2', 'E2', 'F2', 'D3', 'E3', 'F3'].map((l) => { const q = s.snaps['s2-dusk'].table.harbour[sq(l)]; return s.h('div', { class: l }, q.rubble ? s.A.rubble({ label: l, variant: q.w }) : s.A.warehouse({ label: l, variant: q.w, kegs: q.kegs }), l === 'E2' && s.h('i', s.A.icon({ kind: 'guard' }))); })), { x: 1530, y: 490, w: 620, over: true, from: 'right' });
const rules = ['Burn what is insured, but not your stash.', 'Claim now and look guilty, or wait and lose two coins.', 'Wrong accusers pay. So be sure!'];

export default {
  theme: { font: "Superclarendon,'Clarendon Text Pro',Rockwell,Georgia,serif", bg: '#131A33', ink: '#E9E4CF', accent: '#FFB648', dark: '#0B1022' },
  backdrop: (s) => s.A.quayScene({ mood: 'dusk' }),
  avatar: (seat, s) => s.A.merchant(who(s, seat, { mood: ['smug', 'calm', 'shocked', 'shifty'][seat] })),
  chapters: [
    { title: 'The aim', beats: [
      { say: 'This is A Terrible Accident. Four respectable merchants, and a harbour full of gunpowder.', show(s) { s.cover(); } },
      { say: 'Some of the warehouses are secretly insured in your name.', show(s) { s.clear(); house(s, 'house', { kegs: 3 }, { x: 1180, y: 510, w: 620 }); s.put('policy', s.A.policyCard({ label: 'C3', value: 8, kegs: 3, state: 'live' }), { x: 560, y: 500, w: 420, from: 'left' }); } },
      { say: 'When one burns, {pay} you get the money.', show(s) { boom(s, 'boom', 1180, 480, 900); setTimeout(() => { s.drop('house', true); ruin(s, 'rub', 1180, 510, 620); }, 350); setTimeout(() => s.drop('boom'), 1100); }, on: { pay(s) { s.put('coins', s.A.coin({ value: 8 }), { x: 700, y: 760, w: 210, over: true, from: 'drop' }); s.sound('good'); } } },
      { say: 'So you make it burn. Then you swear you were at home, asleep.', show(s) { s.clear(); s.put('me', s.A.merchant(who(s, 0, { mood: 'smug' })), { x: 960, y: 560, w: 560, from: 'up' }); s.put('match', s.A.match({ state: 'lit' }), { x: 1330, y: 520, w: 200, rotate: 10 }); } },
      { say: 'After five nights, the richest merchant wins.', show(s) { s.clear(); [[0, 60, 'smug'], [1, 30, 'calm'], [2, 14, 'shifty'], [3, 4, 'sad']].forEach(([i, c, mood], n) => { s.put('m' + i, s.A.merchantFull(who(s, i, { mood })), { x: 390 + n * 380, y: 470, w: 330, from: 'up' }); s.put('h' + i, s.A.coinHeap({ coins: c }), { x: 390 + n * 380, y: 830, w: [330, 280, 230, 190][n], z: 3 }); }); } },
    ] },
    { card: 1200, title: 'What you have', beats: [
      { say: 'The Mac shows the harbour. {kegs} The barrels are gunpowder: here, three kegs.', show(s) { s.table('s1-dusk'); }, on: { kegs(s) { s.look('table', near, { zoom: 1.9 }); setTimeout(() => s.ring('table', spot('C3')), 950); } } },
      { say: 'Your phone is secret. This is Ana’s. {c3} If C3 burns, Ana gets eight coins.', show(s) { s.hide(); s.phone(0, 'intro'); }, on: { c3(s) { s.ring(0, '.cards > *', { n: 3 }); s.put('pol', s.A.policyCard({ label: 'C3', value: 8, kegs: 3, state: 'live', variant: 14 }), { x: 1480, y: 490, w: 430, over: true, from: 'right' }); } } },
      { say: 'Ana’s own gold is in F1: the stash. Keep yours standing, for ten coins at the end.', show(s) { s.drop('pol'); s.ring(0, '.thing', { n: 0 }); card(s, 'stash', 'right', 'good', s.A.chest(who(s, 0, { state: 'closed' })), s.h('small', 'Ana’s stash'), s.h('b', 'in F1'), s.h('hr'), s.h('small', 'Still standing at the end?'), s.h('b.now', '10 coins')); } },
      { say: 'And you have three matches, for all five nights.', show(s) { s.drop('stash'); s.ring(0, '.thing', { n: 1 }); card(s, 'box', 'right', '', s.A.matchbox({ matches: 3 }), s.h('b', '3 matches'), s.h('small', 'for five nights')); } },
    ] },
    { card: 1200, title: 'How does a fire spread?', beats: [
      { say: 'A match blows up any warehouse with a keg in it.', hold: 3700, show(s) { s.put('sea', s.h('div.ata-l-sea'), { x: 960, y: 500, w: 1240, z: 0, from: 'fade' }); house(s, 'mid', { kegs: 1, variant: 7 }, { x: 960, y: 500 }); setTimeout(() => s.put('match', s.A.match({ state: 'lit' }), { x: 1110, y: 340, w: 110, from: 'right' }), 900); setTimeout(() => { s.drop('match', true); s.drop('mid', true); boom(s, 'boom', 960, 480); ruin(s, 'mid', 960, 500); }, 2600); } },
      { say: 'Then a keg flies to each neighbour: {fly} up, down, left and right.', hold: 5200, show(s) { s.drop('boom'); [['up', 1, 3], ['down', 0, 9], ['left', 2, 12], ['right', 3, 20]].forEach(([k, kegs, variant]) => house(s, k, { kegs, variant }, { x: P[k][0], y: P[k][1], from: 'fade' })); },
        on: { fly(s) { [['up', 2, 3], ['down', 1, 9], ['left', 3, 12], ['right', 0, 20]].forEach(([k, kegs, variant], i) => { const t = i * 420; setTimeout(() => s.put('k' + k, s.A.keg({ fuse: true }), { x: 960, y: 480, w: 100, z: 8, from: 'none' }), t); setTimeout(() => s.move('k' + k, { x: P[k][0] + 45, y: P[k][1] - (k === 'right' ? 75 : 10), rotate: 360, ms: 520 }), t + 60);
          if (kegs) setTimeout(() => { s.drop('k' + k, true); s.drop(k, true); house(s, k, { kegs, variant }, { x: P[k][0], y: P[k][1], from: 'none' }); s.sound('pop'); }, t + 600); }); } } },
      { say: 'And four kegs blow up all by themselves. {go} So the fire jumps on.', show(s) { s.put('four', '3 + 1 = 4 kegs!', { x: 1330, y: 670, over: true, scale: 1.3 }); },
        on: { go(s) { ['kright', 'right', 'four'].forEach((x) => s.drop(x, true)); boom(s, 'boom2', 1330, 480, 620); ruin(s, 'right', 1330, 500); setTimeout(() => s.drop('boom2'), 1500); } } },
    ] },
    { card: 1200, title: 'The first night', beats: [
      { say: 'Each night, everyone secretly picks one warehouse, {keg} and adds a keg, {or} or strikes a match.', async show(s) { s.phone(0, 's1-dusk'); await s.wait(900); await s.tap(0, '.sq', { n: sq('B3') }); },
        on: { keg(s) { card(s, 'c1', 'left', '', icon(s, 'deliver'), s.h('b', 'Add a keg')); }, or(s) { card(s, 'c2', 'right', '', icon(s, 'strike'), s.h('b', 'Strike a match')); } } },
      { say: 'Ana looks at B3. A match there burns three warehouses. {eight} Eight coins for Ana!', show(s) { s.drop('c1'); s.drop('c2'); s.ring(0, '.preview', { pad: 2 }); card(s, 'c3', 'right', '', s.h('small', 'A match burns'), s.h('b', 'B3  C3  D3')); }, on: { eight(s) { card(s, 'c3', 'right', 'good', s.h('small', 'A match burns'), s.h('b', 'B3  C3  D3'), s.h('hr'), s.h('small', 'C3 is insured'), s.h('b.now', '8 coins')); s.sound('good'); } } },
      { say: 'So Ana strikes a match, and looks innocent.', hold: 4300, async show(s) { s.drop('c3'); await tap(s, 0, [['.act', { n: 1 }]]); await s.wait(500); await tap(s, 0, [['.go.seal']]); s.phone(0, 's1-sealed'); } },
      { say: 'On the Mac, kegs roll in. {who} Nobody knows who sent them.', hold: 4400, show(s) { s.hide(); s.table('s1-deliveries'); }, on: { who(s) { s.look('table', facts, { zoom: 1.6 }); } } },
      { say: 'It began at B3.', hold: 2400, show(s) { s.look('table', near, { zoom: 1.6 }); s.table('s1-origins'); } },
      { say: 'Bang!', hold: 1700, gap: 100, show(s) { s.table('s1-wave1'); } },
      { say: 'And the neighbour!', hold: 1700, gap: 100, show(s) { s.table('s1-wave2'); } },
      { say: 'And the next one.', hold: 1900, show(s) { s.table('s1-wave3'); } },
      { say: 'The inspector looks around. One match! So one of you did this.', lead: 1300, hold: 5400, show(s) { s.look('table', facts, { zoom: 1.5 }); s.table('s1-report'); } },
    ] },
    { card: 1200, title: 'Claim it, or keep quiet?', beats: [
      { say: 'Now Ana can claim eight coins. But everybody will see it.', async show(s) { s.phone(0, 's1-claims'); await s.wait(700); s.ring(0, '.half.now', { n: 0, pad: 4 }); card(s, 'now', 'left', '', s.h('small', 'Claim now'), s.h('b', '8 coins'), s.h('hr'), s.h('small', 'Everybody sees it')); } },
      { say: 'Or Ana keeps quiet, and claims later. Every night of waiting costs two coins.', hold: 5000, async show(s) { await tap(s, 0, [['.half.hush', { n: 0 }]]); s.ring(0, '.half.hush', { n: 0, pad: 4 }); card(s, 'later', 'right', '', s.h('small', 'Keep quiet'), s.h('b', '6 coins later'), s.h('hr'), s.h('small', 'Nobody knows')); } },
      { say: 'The envelopes open. Ana has nothing to declare. {cleo} But Cleo claims seven coins!', hold: 5400, show(s) { s.drop('now'); s.drop('later'); s.hide(); s.table('s1-envelope0'); s.look('table', { x: 480, y: 330, w: 900, h: 540 }, { zoom: 1.45 }); }, on: { cleo(s) { s.table('s1-envelope2'); } } },
      { by: 'Ana', say: 'Seven coins, Cleo! What a lucky night for you.', show(s) { s.hide(); s.people(); } },
      { by: 'Cleo', say: 'I was at home! In bed!' },
      { say: 'Then you vote. Whoever gets the most, two at least, goes on trial.', hold: 3700, async show(s) { s.clear(); s.phone(0, 's1-verdict'); s.phone(3, 's1-verdict'); await s.wait(500); await tap(s, 0, [['.face', { n: 1 }]]); await tap(s, 3, [['.face', { n: 2 }]]); } },
      { say: 'Did Cleo strike the match?', hold: 2500, show(s) { s.hide(); s.table('s1-dock'); } },
      { say: 'No! Cleo is innocent. The three wrong accusers each pay Cleo two coins.', hold: 5600, show(s) { s.table('s1-truth'); } },
      { say: 'Cleo’s claim is paid. {me} And Ana got away with it!', hold: 5600, gap: 700, show(s) { s.table('s1-paid', { fresh: false }); s.look('table', { x: 330, y: 140, w: 1110, h: 694 }, { zoom: 1.29 }); },
        on: { me(s) { s.hide(); s.put('me', s.A.merchant(who(s, 0, { mood: 'smug' })), { x: 960, y: 470, w: 560, from: 'up' }); s.put('st', s.A.stamp({ text: 'GOT AWAY WITH IT', sub: 'NOBODY SAW ANYTHING', tone: 'red', w: 900, tilt: -5 }), { x: 960, y: 760, w: 900, z: 4 }); s.sound('good'); } } },
    ] },
    { card: 1200, title: 'What if somebody sees you?', kicker: 'Example', beats: [
      { say: 'From night two, you can post a guard instead. {on} He protects one warehouse.', show(s) { s.phone(1, 's2-dusk'); setTimeout(() => s.tap(1, '.sq', { n: sq('E2') }), 1300); }, on: { async on(s) { await tap(s, 1, [['.act', { n: 2 }]]); nine(s); } } },
      { say: 'And he sees who strikes a match there, {all} or right around it.', on: { all(s) { document.querySelector('.ata-l-nine').classList.add('watched'); s.sound('pop'); } } },
      { say: 'Dov does not know that, and strikes a match at E3.', hold: 4500, async show(s) { s.hide(); s.phone(3, 's2-dusk'); await s.wait(600); await tap(s, 3, [['.sq', { n: sq('E3') }], ['.act', { n: 1 }], ['.go.seal']]); s.phone(3, 's2-dov'); s.put('lit', s.A.match({ state: 'lit' }), { x: 1572, y: 690, w: 84, over: true, z: 9, from: 'left' }); s.sound('bad'); } },
      { say: 'Three more warehouses burn.', hold: 3000, show(s) { s.clear(); s.hide(); s.table('s2-wave1'); s.look('table', { x: 220, y: 330, w: 670, h: 390 }, { zoom: 1.9 }); setTimeout(() => s.table('s2-wave2'), 1100); } },
      { say: 'Ana now claims C3, for six coins. {dov} And Dov claims eight.', hold: 4900, show(s) { s.table('s2-envelope0', { fresh: false }); s.look('table', facts, { zoom: 1.6 }); },
        on: { dov(s) { s.table('s2-envelope3', { fresh: false }); } } },
      { say: 'But Ben’s phone knows who struck the match.', hold: 4400, async show(s) { s.hide(); s.phone(1, 's2-hearing'); await s.wait(600); await tap(s, 1, [['button.folder']]); await s.wait(400); s.ring(1, '.papers .note', { n: 1 }); card(s, 'saw', 'right', '', icon(s, 'eye'), s.h('b', 'Dov struck a match at E3'), s.h('hr'), s.h('small', 'Only Ben can see this')); } },
      { by: 'Ben', say: 'Dov, it was you. My guard saw everything.', show(s) { s.clear(); s.hide(); s.people({ seats: [1, 3] }); } },
      { by: 'Dov', say: 'Your guard drinks! It was Ana!' },
      { say: 'Guilty! Dov’s unpaid claims are torn up, and Dov pays each accuser two coins.', hold: 6400, show(s) { s.clear(); s.table('s2-truth'); } },
    ] },
    { card: 1200, title: 'Can it burn without a match?', kicker: 'Example', beats: [
      { by: 'Ana', say: 'Ben, E5 has two kegs. Shall we each add one?', show(s) { s.people({ seats: [0, 1] }); } },
      { by: 'Ben', say: 'Two, three, four. What a terrible accident.' },
      { say: 'So each secretly adds a keg. Now there are four.', hold: 3900, show(s) { s.clear(); s.table('s3-deliveries'); s.look('table', corner, { zoom: 2 }); setTimeout(() => s.ring('table', spot('E5')), 1900); } },
      { say: 'Bang!', hold: 3800, show(s) { s.table('s3-origins', { fresh: false }); setTimeout(() => s.table('s3-wave1'), 500); setTimeout(() => s.table('s3-wave2'), 2100); } },
      { say: 'No match, so nobody is guilty. No vote, and every claim is paid.', hold: 5000, show(s) { s.look('table', { x: 330, y: 190, w: 1110, h: 694 }, { zoom: 1.29 }); s.table('s3-paid', { fresh: false }); } },
    ] },
    { card: 1200, title: 'How it ends', beats: [
      { say: 'After night five, the harbour confesses. {away} Every match you got away with pays five coins.', hold: 6000, show(s) { s.table('conf-orders'); s.look('table', facts, { zoom: 1.6 }); }, on: { away(s) { s.look('table'); s.table('conf-stamp-gotAway'); } } },
      { say: 'Then the stashes open. {open} Ana’s still stands: ten coins!', hold: 4500, show(s) { s.table('chest0'); s.look('table', { x: 340, y: 50, w: 1100, h: 680 }, { zoom: 1.3 }); }, on: { open(s) { s.table('open0'); } } },
      { say: 'But Cleo’s has burnt. Nothing!', hold: 3300, show(s) { s.table('chest2'); setTimeout(() => s.table('open2'), 900); } },
      { say: 'So Ana wins, by five coins.', hold: 3200, show(s) { s.look('table'); s.table('end'); setTimeout(() => s.look('table', { x: 200, y: 40, w: 1040, h: 620 }, { zoom: 1.33 }), 700); } },
    ] },
    { card: 1200, title: 'Remember three things', beats: [
      { say: 'One: burn what is insured, but not your stash.', show(s) { s.list('Remember three things', rules.slice(0, 1)); s.sound('pop'); } },
      { say: 'Two: claim now and look guilty, or wait and lose two coins.', show(s) { s.list('Remember three things', rules.slice(0, 2)); s.sound('pop'); } },
      { say: 'Three: wrong accusers pay. So be sure!', show(s) { s.list('Remember three things', rules); s.sound('pop'); } },
      { say: 'Good night, merchants. And mind the gunpowder!', hold: 3400, show(s) { s.clear(); [0, 1, 2, 3].forEach((i) => s.put('m' + i, s.A.merchantFull(who(s, i, { mood: 'smug' })), { x: 390 + i * 380, y: 500, w: 360, from: 'up' })); s.sound('end'); } },
    ] },
  ],
};
