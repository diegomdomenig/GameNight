// How to play Vanishing Ink. Words, pictures and example rounds; see tools/video/GUIDE.md
const card = (s, id, good, at, o = {}) => s.put(id, s.A.goodCard(good, o), { w: 200, ...at });
const label = (s, id, text, at, cls = '') => s.put(id, s.h('div.vl-tag' + cls, text), at);
const side = (s, seat, cards, sig = 'ink') => ({ player: s.players[seat], cards, coins: 0, sig, twice: [] });
const paper = (s, id, sigs, at) => s.put(id, s.A.contract({ state: 'signed', place: 1, left: side(s, 0, ['silk'], sigs[0]), right: side(s, 1, ['tea'], sigs[1]) }), { w: 900, ...at });
// Holds the eye until the bottles show their names, then taps the wanted one
async function ink(s, seat, want, o = {}) {
  let n = 0; const held = s.tap(seat, '.peek', { hold: o.hold || 1500 });
  await s.wait(1000); s.page(seat, (w, d) => { n = [...d.querySelectorAll('.bottle .label')].findIndex((x) => x.textContent === want); });
  await held; await s.wait(o.rest || 250); await s.tap(seat, '.bottle', { n });
}
const press = (s, seat, sel) => s.page(seat, (w, d) => { const b = d.querySelector(sel); b.dispatchEvent(new w.PointerEvent('pointerdown', { bubbles: true, cancelable: true, pointerId: 7, button: 0, pointerType: 'touch' })); });
const swap = (s, at) => s.put('ar', s.svg('<path d="M14 34H78M62 14L82 34L62 54M86 74H22M38 54L18 74L38 94" fill="none" stroke="#2B1D14" stroke-width="21" stroke-linecap="round" stroke-linejoin="round"/><path d="M14 34H78M62 14L82 34L62 54M86 74H22M38 54L18 74L38 94" fill="none" stroke="#FFF3C8" stroke-width="10" stroke-linecap="round" stroke-linejoin="round"/>', '0 0 100 108'), { w: 110, z: 3, ...at });
// Two people and the two cards they talk about
const bargain = (s, seats, left, right) => { s.people({ seats, step: 1120 }); card(s, 'a', left, { x: 810, y: 640, w: 230 }); card(s, 'b', right, { x: 1110, y: 640, w: 230 }); swap(s, { x: 960, y: 640 }); };
// The most important rule, as one picture
const half = (s, id, x, from, head, good, whose, a, b) => s.put(id, s.h('div.vl-half', s.h('h3', head), s.h('div.vl-row', s.A.goodCard(good), s.h('div.vl-ink', s.A.inkBottle(), s.h('b', whose))), s.h('p', s.h('i.real', 'Real'), a), s.h('p', s.h('i.fake', 'Vanishing'), b)), { x, y: 500, w: 780, from });
// What one bottle means, beside the phone, on the side where the bottle stands
const bottle = (s, seat, want, text) => s.page(seat, (w, d) => { const n = [...d.querySelectorAll('.bottle .label')].findIndex((x) => x.textContent === want); s.put('is' + want, s.h('div.vl-bottle' + (want === 'REAL' ? '.real' : '.fake'), s.h('b', want === 'REAL' ? 'Real ink' : 'Vanishing ink'), s.h('span', text)), { x: n ? 1500 : 420, y: 780, w: 560, from: n ? 'right' : 'left', over: true }); });
const BENS = { x: 560, y: 52, w: 880, h: 550 }; // Ben's corner of the table, with both contracts
const film = {
  theme: { font: "'Hoefler Text',Baskerville,Georgia,serif", dark: '#24140C' },
  backdrop: (s) => { document.body.classList.add('game-vanishing-ink'); s.A.installMotion(document.head); return s.A.countingHouse({ bare: true }); },
  avatar: (seat, s) => merchant(s, seat),
  chapters: [
    { title: 'The aim', beats: [
      { say: 'This is Vanishing Ink. You are merchants, and not all of you are honest.', show(s) { s.cover(); } },
      { say: 'You collect goods that match, {sell} and sell them for coins.',
        show(s) { s.clear(); [0, 1, 2].forEach((i) => card(s, 't' + i, 'tea', { x: 480 + 480 * i, y: 490, w: 270, from: 'drop' })); },
        on: { async sell(s) { [0, 1, 2].forEach((i) => s.move('t' + i, { x: 560 + 90 * i, rotate: -8 + 8 * i })); await s.wait(500); s.put('arrow', s.A.icon('next'), { x: 1040, y: 490, w: 150 }); s.put('pile', s.A.coinPile(6), { x: 1370, y: 490, w: 420 }); s.sound('good'); } } },
      { say: 'To get them, you sign contracts with each other. {gone} But some signatures are fake.', hold: 5000,
        show(s) { s.clear(); paper(s, 'paper', ['write', 'write'], { x: 960, y: 500, w: 1120, from: 'drop' }); },
        on: { gone(s) { s.A.setSignature(document.querySelector('#art .vi-sig-right'), 'fade'); s.sound('bad'); } } },
      { say: 'After four rounds, the most coins wins.', show(s) { s.clear(); s.big('Four rounds. Most coins wins.', null, { y: 170 }); s.put('laurel', s.A.laurel(), { x: 960, y: 610, w: 600, from: 'fade' }); s.put('pile', s.A.coinPile(20), { x: 960, y: 600, w: 330, from: 'drop' }); } },
    ] },
    { title: 'What you have', beats: [
      { say: 'The Mac is your shared table. Everybody gets five cards, face up.', hold: 4600, async show(s) { s.table('round1-card', { fresh: true }); await s.wait(900); s.table('round1-goods'); await s.wait(2100); for (const [x, y] of [[14, 168], [986, 168], [986, 669], [14, 669]]) s.ring('table', { x: x + 4, y, w: 434, h: 118 }); } },
      { say: 'One card alone sells for one coin. {two} Two alike make three. {three} Three alike make six. {four} And four make ten!',
        show(s) { s.hide(); [1, 2, 3, 4].forEach((n) => s.put('row' + n, s.h('div.vl-set', s.h('div.fan', Array.from({ length: n }, () => s.A.goodCard('tea'))), s.h('b', '')), { x: [230, 640, 1105, 1625][n - 1], y: 500, w: 440, from: 'fade' })); pay(s, 1); },
        on: { two(s) { pay(s, 2); }, three(s) { pay(s, 3); }, four(s) { pay(s, 4); } } },
      { say: 'Your phone is secret. Hold the button to meet your patron, a customer who pays you extra.', hold: 5200, async show(s) { s.clear(); s.phone(0, 'patron', { fresh: true }); await s.wait(1700); await s.tap(0, '.look', { hold: 60000 }); } },
      { say: 'Ana’s patron loves tea. {two} Every tea Ana sells earns two hidden coins.', on: { two(s) { s.put('eq', s.h('div.vl-eq', s.A.goodCard('tea'), s.h('b', '='), s.A.coin(), s.A.coin()), { x: 1560, y: 470, w: 560, from: 'right', over: true }); label(s, 'hid', 'paid at the very end', { x: 1560, y: 690, over: true }); } } },
    ] },
    { title: 'First, make a deal', beats: [
      { say: 'There are no turns. {talk} Everybody haggles at once, out loud, until the clock runs out.', show(s) { s.people(); }, on: { async talk(s) { for (const [i, t] of [[1, 'Who has silk?'], [3, 'Wine! Cheap wine!'], [0, 'Tea, please!'], [2, 'What do I get?']]) { s.put('say' + i, s.h('div.vl-say', t), { x: 300 + 440 * i, y: i % 2 ? 400 : 330 }); s.sound('pop'); await s.wait(420); } } } },
      { by: 'Ana', say: 'I have two teas. Who has a third?', show(s) { [0, 1, 2, 3].forEach((i) => s.drop('say' + i, true)); s.people({ seats: [0, 1], step: 1120 }); card(s, 'a', 'tea', { x: 830, y: 640, w: 230 }); card(s, 'b', 'tea', { x: 950, y: 640, w: 230 }); } },
      { by: 'Ben', say: 'Me! But I want your silk for it.', show(s) { bargain(s, [0, 1], 'silk', 'tea'); } },
      { say: 'So Ana writes the deal on the phone. Ana gives silk, {tea} and Ben gives tea. {coins} You can add coins too.', async show(s) { s.clear(); s.phone(0, 'round1-market-open', { fresh: true }); await s.wait(450); await s.tap(0, 'text=Ben', { travel: 420, after: 60 }); await s.wait(200); await s.tap(0, 'section .card[aria-label="Silk"]', { travel: 420, after: 40 }); label(s, 'l1', 'Ana gives', { x: 440, y: 250, over: true }); card(s, 'g1', 'silk', { x: 440, y: 480, w: 250, from: 'left', over: true }); }, on: { async tea(s) { await s.tap(0, 'section:nth-of-type(2) .card[aria-label="Tea"]', { travel: 380, after: 0 }); label(s, 'l2', 'Ben gives', { x: 1480, y: 250, over: true }); card(s, 'g2', 'tea', { x: 1480, y: 480, w: 250, from: 'right', over: true }); }, coins(s) { s.ring(0, '.coins', { n: 0, pad: 5 }); s.ring(0, '.coins', { n: 1, pad: 5 }); } } },
      { say: 'Then Ana signs, with one of two bottles. {real} Real ink keeps the promise. {van} Vanishing ink is a fake. It gives nothing, and you only have two.', hold: 8300, async show(s) { await s.wait(700); await s.tap(0, '.peek', { hold: 8000 }); },
        on: { real(s) { ['l1', 'l2', 'g1', 'g2'].forEach((k) => s.drop(k)); s.ring(0, 'text=REAL', { pad: 6 }); bottle(s, 0, 'REAL', 'keeps the promise'); }, van(s) { s.ring(0, 'text=VANISHING', { pad: 6 }); bottle(s, 0, 'VANISHING', 'a fake: gives nothing'); } } },
      { say: 'Let go, and they look the same. Nobody else can tell which one Ana taps.', hold: 4700, async show(s) { s.drop('isREAL'); s.drop('isVANISHING'); let n = 1; await s.wait(2100); await s.tap(0, '.bottle', { n }); await s.wait(950); s.phone(0, 'ana-offers-ben'); } },
      { say: 'The offer lands on the table. Ben agrees, and picks an ink too.', hold: 6700, async show(s) { s.hide(); s.table('ana-offers-ben', { fresh: true }); s.phone(1, 'ana-offers-ben', { fresh: true }); s.ring('table', { x: 584, y: 60, w: 272, h: 180 }); await s.wait(1000); await s.tap(1, '.t-answer'); await s.wait(200); await s.tap(1, 'text=Agree'); await s.wait(200); await ink(s, 1, 'REAL', { hold: 1100 }); } },
      { say: 'Deal! {more} Every round, you can sign one contract with each player.', hold: 5200, async show(s) { s.table('ana-ben-signed'); s.phone(1, 'ana-ben-signed'); s.hide(1); s.look('table', { x: 480, y: 52, w: 480, h: 240 }, { zoom: 2 }); }, on: { async more(s) { await s.wait(900); s.look('table'); [[1, 584, 60], [4, 14, 396], [5, 438, 396]].forEach(([, x, y]) => s.ring('table', { x, y, w: 266, h: 176 })); } } },
      { say: 'So your ink decides what you give. {theirs} Their ink decides what you get.', hold: 6500, show(s) { s.hide(); half(s, 'give', 530, 'left', 'What you give', 'silk', 'Your ink', 'your card really goes', 'you keep your card'); }, on: { theirs(s) { half(s, 'get', 1390, 'right', 'What you get', 'tea', 'Their ink', 'you get their card', 'you get nothing'); } } },
    ] },
    { title: 'A shady deal', card: false, beats: [
      { by: 'Dov', say: 'Cleo, my amber for your wine?', show(s) { bargain(s, [2, 3], 'wine', 'amber'); } },
      { by: 'Cleo', say: 'You look shifty.' },
      { by: 'Dov', say: 'That is just my face.' },
      { say: 'They both sign. On the table, it looks perfect.', show(s) { s.clear(); s.table('cleo-dov-signed', { fresh: true }); s.look('table', { x: 480, y: 660, w: 480, h: 230 }, { zoom: 1.8 }); } },
      { say: 'But look at their phones. Cleo signed in real ink. {dov} Dov did not!', hold: 5600, async show(s) { s.hide(); s.phone(2, 'cleo-dov-signed', { fresh: true }); s.phone(3, 'cleo-dov-signed', { fresh: true }); await s.wait(500); press(s, 2, '.eye.in-bar'); press(s, 3, '.eye.in-bar'); await s.wait(500); for (const p of [2, 3]) s.look(p, { x: 0, y: 560, w: 260, h: 60 }, { zoom: 1.5 }); await s.wait(600); s.ring(2, '.inkline i', { stay: true, pad: 7 }); s.put('r', s.h('div.vl-bottle.real', s.h('span', 'Cleo signed'), s.h('b', 'Real')), { x: 300, y: 335, over: true, from: 'left' }); }, on: { dov(s) { s.ring(3, '.inkline i', { pad: 7 }); s.put('v', s.h('div.vl-bottle.fake', s.h('span', 'Dov signed'), s.h('b', 'Vanishing')), { x: 1620, y: 335, over: true, from: 'right' }); s.sound('bad'); } } },
    ] },
    { title: 'Who is lying?', beats: [
      { say: 'When time is up, the lights go out. {one} Accuse one signature, {no} or nobody.', show(s) { s.table('who-is-lying', { fresh: true }); s.phone(2, 'who-is-lying', { fresh: true }); }, on: { one(s) { s.ring(2, { x: 6, y: 240, w: 378, h: 290 }, { pad: 0 }); }, no(s) { s.ring(2, 'button.go'); } } },
      { say: 'Catch a fake, and you win three coins. {honest} Accuse an honest signature, and you pay three.', show(s) { s.put('w', s.h('div.vl-bottle.real', s.h('b', 'Fake? Win 3')), { x: 735, y: 420, over: true }); }, on: { honest(s) { s.put('p', s.h('div.vl-bottle.fake', s.h('b', 'Honest? Pay 3')), { x: 735, y: 560, over: true }); } } },
      { by: 'Cleo', say: 'Dov. It was the face.', hold: 3300, async show(s) { s.drop('w'); s.drop('p'); await s.wait(200); await s.tap(2, 'button.sig[aria-label^="Dov"]'); s.phone(2, 'cleo-picks-dov'); await s.wait(400); await s.tap(2, 'text=Accuse Dov'); s.phone(2, 'cleo-locked'); } },
      { say: 'Fake! The contract is torn up. Cleo keeps the wine, and Dov must pay three coins.', lead: 2000, hold: 7000, async show(s) { s.hide(2); s.table('candle-burns', { fresh: true }); await s.wait(1050); s.table('dov-is-fake'); } },
      { say: 'Ana and Ben both meant it. {move} Their cards change places, and each earns two coins for honesty.', hold: 6300, async show(s) { s.table('ana-ben-lift'); await s.wait(300); s.table('ana-ben-first'); await s.wait(900); s.table('ana-ben-second'); }, on: { async move(s) { await s.wait(300); s.table('ana-ben-move'); } } },
    ] },
    { title: 'Sold!', card: false, beats: [
      { say: 'Then the Mac sells everything. Ana’s three teas make six, and two single cards add two.', async show(s) { s.table('ana-ben-move', { fresh: true }); s.look('table', { x: 0, y: 52, w: 560, h: 290 }, { zoom: 2.2 }); await s.wait(1100); s.table('ana-sells'); } },
      { say: 'Ten to start, two for honesty, and these eight. Twenty!', show(s) { s.sum([{ t: 10, note: 'start' }, '+', { t: 2, note: 'honesty' }, '+', { t: 8, note: 'market' }, '=', { t: 20, good: true }], { step: 420, y: 780 }); } },
      { say: 'Next round: new cards, {ink} one more vanishing ink, {rule} and a new rule, which the Mac explains.', hold: 4400, show(s) { s.look('table'); s.table('round2-card', { fresh: true }); }, on: { ink(s) { s.ring('table', '.vi-vials', { n: 0 }); }, rule(s) { s.ring('table', { x: 420, y: 314, w: 600, h: 330 }); } } },
    ] },
    { title: 'What if nobody accuses Dov?', kicker: 'Example', beats: [
      { say: 'The same contract, but everybody trusts Dov. {cleo} Cleo meant it. {dov} Dov did not!', hold: 5400, show(s) { s.table('nobody-cleo-dov-lift', { fresh: true }); }, on: { cleo(s) { s.table('nobody-cleo-dov-first'); }, dov(s) { s.table('nobody-cleo-dov-second'); } } },
      { say: 'So Dov gets the wine, and keeps the amber. Cleo gets fresh air.', hold: 4100, show(s) { s.table('nobody-cleo-dov-move'); } },
      { say: 'With three wines, {nine} Dov sells for nine. {five} Cleo sells for five.', show(s) { s.table('nobody-dov-sells', { fresh: true }); s.look('table', { x: 0, y: 330, w: 990, h: 570 }, { zoom: 1.45 }); }, on: { nine(s) { s.ring('table', '.vt-row', { n: 4, pad: 2 }); }, five(s) { s.ring('table', '.vt-row', { n: 3, pad: 2 }); } } },
    ] },
    { title: 'What does a red line mean?', kicker: 'Example', beats: [
      { say: 'Ben has only one amber, and has promised it to Cleo.', show(s) { s.table('ben-promises-cleo', { fresh: true }); s.look('table', BENS, { zoom: 1.6 }); s.ring('table', { x: 1165, y: 168, w: 82, h: 118 }); } },
      { by: 'Ana', say: 'Ben, my spice for your amber?', show(s) { s.table('ana-asks-ben'); } },
      { by: 'Ben', say: 'Of course!', hold: 2400, show(s) { s.table('red-line'); } },
      { by: 'Cleo', say: 'Hey! That amber is mine!' },
      { say: 'A red line means one card, promised twice. At least one signature is fake.', show(s) { s.ring('table', 'text=PROMISED TWICE'); } },
      { say: 'The fake {fade} was the one for Cleo. Ben takes the wine, and Cleo gets nothing.', hold: 4300, show(s) { s.look('table'); s.table('red-cleo-first', { fresh: true }); }, on: { async fade(s) { s.table('red-cleo-second'); await s.wait(1500); s.table('red-cleo-move'); } } },
    ] },
    { title: 'The last round', card: false, beats: [
      { say: 'In round four, everything sells for double. {one} But you may only swap one card for one card.', show(s) { s.table('round4-market-open', { fresh: true }); s.look('table', { x: 480, y: 52, w: 520, h: 340 }, { zoom: 1.7 }); s.ring('table', '.vt-tariff', 'Double!'); }, on: { one(s) { s.look('table'); s.ring('table', { x: 490, y: 608, w: 460, h: 92 }); } } },
      { say: 'Then the patrons pay. Ben looks richest, with sixty-one coins. {ana} Ana has fifty-seven.', show(s) { s.table('unmask-dov-envelope'); s.ring('table', 'text=61'); }, on: { ana(s) { s.ring('table', 'text=57'); } } },
      { say: 'But Ana sold eight teas. Sixteen hidden coins! {ink} Two unused vanishing inks add one each.', hold: 6600, async show(s) { s.table('unmask-ana-envelope', { fresh: true }); await s.wait(700); s.table('unmask-ana-patron'); }, on: { ink(s) { s.table('unmask-ana-total'); } } },
      { say: 'Seventy-five in all. Ana wins!', hold: 3700, async show(s) { s.table('winner', { fresh: true }); await s.wait(1100); s.ring('table', '.vt-champ', { pad: 4 }); } },
    ] },
    { title: 'Remember three things', card: false, beats: [
      { say: 'One: collect goods that match.', show(s) { s.list('Remember three things', ['Collect goods that match.']); s.sound('pop'); } },
      { say: 'Two: your ink decides what you give. Their ink decides what you get.', show(s) { s.list('Remember three things', ['', 'Your ink: what you give. Their ink: what you get.']); s.sound('pop'); } },
      { say: 'Three: a signature is only a promise. Watch their faces.', show(s) { s.list('Remember three things', ['', '', 'A signature is only a promise. Watch their faces.']); s.sound('pop'); } },
      { say: 'Happy trading. Trust your family. {mostly} Mostly.', hold: 3700, show(s) { s.clear(); s.people({ y: 560 }); s.put('sign', s.A.titleSign(), { x: 960, y: 270, w: 820, from: 'drop' }); }, on: { mostly(s) { s.sound('end'); } } },
    ] },
  ],
};
for (const b of film.chapters.flatMap((c) => c.beats)) b.gap ??= 300;
export default film;

function pay(s, n) { const b = document.querySelectorAll('.vl-set')[n - 1]; b.classList.add('on'); b.lastChild.textContent = [1, 3, 6, 10][n - 1]; b.lastChild.append(s.A.coin()); s.sound('pop'); }
// Four merchants: wooden pawns with a hat, and eyes that cannot keep still
function merchant(s, seat) {
  const p = s.players[seat], ink = '#2B1D14', shifty = seat === 3, dx = [0, 0, -1.4, 2.6][seat];
  const hat = [
    `<path d="M24 17Q50 6 76 17Q66 22 50 22T24 17Z" fill="#7E2A3A" stroke="${ink}" stroke-width="2.4"/><path d="M36 14Q38-1 50-1T64 14Q50 19 36 14Z" fill="#94384A" stroke="${ink}" stroke-width="2.4"/><path d="M62 10Q74-10 82-2Q80 8 64 13Z" fill="#FBF1D8" stroke="${ink}" stroke-width="1.8"/>`,
    `<path d="M33 17Q32-2 50-2T67 17Q50 11 33 17Z" fill="#C9973A" stroke="${ink}" stroke-width="2.4"/><path d="M31 18Q50 9 69 18L68 11Q50 4 32 11Z" fill="#7A5414" stroke="${ink}" stroke-width="2"/>`,
    `<path d="M30 17Q26 2 46-2Q70-6 70 17Q50 8 30 17Z" fill="#6B3A6E" stroke="${ink}" stroke-width="2.4"/><path d="M31 14Q50-4 68 4M35 5Q52 2 69 12" stroke="#B184B4" stroke-width="2.4" fill="none"/><circle cx="50" cy="7" r="4" fill="#E8B84A" stroke="${ink}" stroke-width="1.6"/>`,
    `<path d="M27 17H73" stroke="${ink}" stroke-width="7" stroke-linecap="round"/><path d="M35 16L33-9H67L65 16Z" fill="#33302E" stroke="${ink}" stroke-width="2.4"/><path d="M34.6 10H65.4L66 4H34Z" fill="#9E3B2C"/>`][seat];
  const lid = shifty ? `<path d="M37 24H49V27H37ZM52 24H64V27H52Z" fill="${p.color}" stroke="${ink}" stroke-width="1.4"/><path d="M39 38Q45 33 50.500 37Q56 33 62 38Q56 40 50.500 38Q45 40 39 38Z" fill="${ink}"/>` : '';
  const mouth = ['<path d="M44 37q6 5 12 0"/>', '<path d="M43 36q7 8 14 0"/>', '<path d="M45 39h10"/>', '<path d="M46 42q6 3 10-1"/>'][seat];
  return s.svg(`<path d="M50 6c13 0 21 9 21 21 0 6-2 10-5 14 16 5 30 12 30 22 0 7-8 9-20 8l8 33c1 5-1 8-6 8H60L50 92 40 112H22c-5 0-7-3-6-8l8-33C12 72 4 70 4 63c0-10 14-17 30-22-3-4-5-8-5-14C29 15 37 6 50 6z" fill="${p.color}" stroke="${ink}" stroke-width="3.6" stroke-linejoin="round"/><path d="M34 41Q50 50 66 41" stroke="${ink}" stroke-width="2" opacity=".5" fill="none"/>
    <circle cx="43" cy="28" r="5" fill="#fff" stroke="${ink}" stroke-width="1.6"/><circle cx="58" cy="28" r="5" fill="#fff" stroke="${ink}" stroke-width="1.6"/><g fill="${ink}"><circle cx="${43 + dx}" cy="28.500" r="2.300"/><circle cx="${58 + dx}" cy="28.500" r="2.300"/></g>${lid}<g stroke="${ink}" stroke-width="2.300" fill="none" stroke-linecap="round">${mouth}</g>${hat}`, '0 -14 100 130');
}
