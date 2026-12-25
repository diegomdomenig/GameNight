// How to play Mind the Chandelier. Words, pictures and example rounds; see tools/video/GUIDE.md
const ANA = 0, BEN = 1, CLEO = 2, DOV = 3;
const CENTRE = { x: 412, y: 60, w: 616, h: 800 };                                   // the stage of the auction room, between the four families
const piece = (s, short) => s.A.piece({ ...s.snaps.results.table.pieces.find((p) => p.short === short), size: 300 });
const face = (s, seat, mood = 'calm') => s.A.portrait({ seat, color: s.players[seat].color, mood, size: 300 });
const wreck = (s, short, kind = 'shards') => s.A.wreck({ kind, material: s.snaps.results.table.pieces.find((p) => p.short === short).material, size: 300 });
const stamp = (s, word) => s.A.stamp({ word, w: 300 });
const words = (s, text, cls = '') => s.h('div.mcl-words' + cls, text);
// A finger that rests on "hold to see". The page wants to know where the finger is, so that the note does not open under it
async function hold(s, seat, target, ms, o = {}) {
  s.page(seat, (win) => { if (win.mclFinger) return; win.mclFinger = true; const Real = win.PointerEvent; win.PointerEvent = class extends Real { constructor(n, i) { super(n, { clientX: 195, clientY: win.mclY || 0, ...i }); } }; });
  s.page(seat, (win) => { win.mclY = o.y ?? 760; });
  await s.tap(seat, target, { hold: ms, ...o });
}
// The camera on the stage of the auction room. The cut-off shelves of the families beside it go dark
const sides = (s, dark) => s.page('table', (win, doc) => { let i = 0; for (const x of [0, 1034]) { const id = 'mclSide' + i++; let e = doc.getElementById(id); if (!e) { e = doc.createElement('div'); e.id = id; e.style.cssText = `position:fixed;left:${x}px;top:0;width:406px;height:900px;background:#081614;opacity:0;transition:opacity .5s;pointer-events:none;z-index:99`; doc.body.append(e); e.getBoundingClientRect(); } e.style.opacity = dark ? 0.86 : 0; } });
const stage = (s, rect, zoom) => { s.look('table', rect, { zoom }); sides(s, true); };
const taps = async (s, seat, list, after = 240) => { for (const x of list) await s.tap(seat, x, { travel: 430, after }); };

const film = {
  theme: { font: "Futura,'Century Gothic','Avenir Next',sans-serif", dark: '#081614' },
  backdrop: (s) => s.A.room({}),
  avatar: (seat, s) => face(s, seat),
  chapters: [
    { title: 'The aim', beats: [
      { say: 'This is Mind the Chandelier. {fam} You are four grand families, all broke.', show(s) { s.cover(); }, on: { fam(s) { s.clear(); s.people(); } } },
      { say: 'So you sell each other treasures. {fake} Half of them are forgeries.', show(s) { s.clear(); ['teapot', 'globe', 'swan', 'elephant'].forEach((p, i) => setTimeout(() => s.put('t' + i, piece(s, p), { x: 330 + 420 * i, y: 500, w: 390, from: 'drop' }), 160 * i)); },
        on: { fake(s) { s.put('f1', stamp(s, 'FORGERY'), { x: 750, y: 640, w: 350, rotate: -8, z: 3 }); s.put('f3', stamp(s, 'FORGERY'), { x: 1590, y: 640, w: 350, rotate: 7, z: 3 }); s.sound('bad'); } } },
      { say: 'And every round, a chandelier {drop} crashes down on somebody’s treasure.', show(s) { s.clear(); s.put('t', piece(s, 'teapot'), { x: 960, y: 690, w: 380, from: 'fade' }); s.put('ch', s.A.chandelier({ size: 640 }), { x: 960, y: 210, w: 640, from: 'fade' }); }, on: { drop(s) { return crash(s, 'teapot', 960); } } },
      { say: 'After three rounds, the richest family wins.', show(s) { s.clear(); [[ANA, 24, 'glum'], [BEN, 17, 'glum'], [CLEO, 50, 'smug'], [DOV, 9, 'shock']].forEach(([seat, n, mood], i) => { const x = [300, 700, 1160, 1620][i], top = seat === CLEO; s.put('p' + i, face(s, seat, mood), { x, y: top ? 390 : 440, w: top ? 400 : 270, from: 'up' }); s.put('c' + i, s.A.coinStack({ n, size: 100 }), { x, y: 790, w: 72 * Math.ceil(n / 10), from: 'up' }); }); s.sound('good'); } },
    ] },

    { title: 'Your secret phone', beats: [
      { say: 'The Mac is the auction room. You start with twenty coins, {boat} and one heirloom, always genuine.', show(s) { s.table('intro'); s.look('table', { x: 10, y: 66, w: 400, h: 400 }, { zoom: 2 }); setTimeout(() => s.ring('table', { x: 268, y: 74, w: 122, h: 50 }, 'Coins'), 1700); }, on: { boat(s) { s.ring('table', { x: 40, y: 190, w: 120, h: 110 }, 'Heirloom'); } } },
      { say: 'Your phone is secret. {hold} Hold a finger on it for the truth. Ben’s horse is a forgery!', show(s) { s.look('table'); s.table('deal'); s.phone(BEN, 'deal'); }, on: { async hold(s) { await hold(s, BEN, 'text=Hold to see if it is real', 5000); } } },
      { say: 'Only Ben knows, and Ben may lie.', lead: 60, show(s) { s.ring(BEN, '.strip,.card,[class*=card]', { pad: 4 }); } },
    ] },

    { title: 'Would you buy this horse?', kicker: 'Round one', beats: [
      { say: 'Each round, everybody sells one piece. {ben} Ben goes first.', show(s) { s.table('deal'); stage(s, { x: 412, y: 420, w: 616, h: 460 }, 1.75); }, on: { ben(s) { s.table('pitch-ben-sells-horse'); stage(s, { x: 412, y: 340, w: 616, h: 480 }, 1.75); } } },
      { say: 'The estimate is twelve.', show(s) { s.ring('table', { x: 664, y: 584, w: 112, h: 92 }); } },
      { say: 'If it is genuine, it pays twelve coins at the end. {fake} A forgery pays nothing.', show(s) { s.hide(); s.put('h', piece(s, 'rocking horse'), { x: 480, y: 500, w: 600, from: 'fade' }); s.put('g', stamp(s, 'GENUINE'), { x: 1090, y: 330, w: 420 }); s.put('g2', s.A.coinStack({ n: 12, size: 200 }), { x: 1480, y: 330, w: 170 }); s.put('g3', words(s, '12'), { x: 1660, y: 340 }); },
        on: { fake(s) { s.put('f', stamp(s, 'FORGERY'), { x: 1090, y: 660, w: 420 }); s.put('f2', words(s, '0'), { x: 1660, y: 660 }); s.sound('bad'); } } },
      { by: 'Ben', say: 'Pure crystal! The artist wept when he finished it.', gap: 300, show(s) { s.clear(); s.people({ seats: [BEN, CLEO], step: 1080 }); s.put('h', piece(s, 'rocking horse'), { x: 960, y: 620, w: 520, from: 'fade' }); } },
      { by: 'Cleo', say: 'Ben. It has human feet.' },
      { say: 'The others bid in secret. Ana offers five.', hold: 3800, async show(s) { s.clear(); sides(s, false); s.table('bid-horse-two-sealed'); s.phone(ANA, 'bid-horse-two-sealed'); await s.wait(1000); await taps(s, ANA, ['text=+5']); await s.wait(400); await taps(s, ANA, ['text=Bid 5']); } },
      { say: 'That is the most, so Ana pays Ben five {own} and gets the horse.', show(s) { s.hide(ANA); s.table('sold-horse-to-ana-5'); }, on: { own(s) { s.ring('table', { x: 150, y: 180, w: 130, h: 125 }); } } },
      { say: 'A letter tells {open} the buyer the truth. Oh dear.', hold: 4500, show(s) { s.table('letter-ana-sealed'); s.phone(ANA, 'letter-ana-sealed'); }, on: { async open(s) { await taps(s, ANA, ['text=Open the letter']); s.phone(ANA, 'letter-ana-open-forgery'); s.table('letter-ana-open-forgery'); } } },
      { by: 'Ana', say: 'Oh. How… lovely.', show(s) { s.hide(ANA); stage(s, { x: 412, y: 220, w: 616, h: 560 }, 1.6); } },
      { say: 'Later, Cleo buys a birdcage from Ana.', show(s) { sides(s, false); s.look('table'); s.table('sold-birdcage-to-cleo-3'); setTimeout(() => s.ring('table', { x: 1300, y: 606, w: 118, h: 118 }), 1400); } },
    ] },

    { title: 'Why insure a forgery?', kicker: 'Round one', beats: [
      { say: 'Next, secretly insure one piece you own. It is free.', show(s) { s.table('insure-open'); s.phone(ANA, 'insure-open'); } },
      { say: 'If it is smashed this round, {drop} you get its full estimate. {fake} Even for a forgery!', show(s) { s.hide(); s.put('t', piece(s, 'rocking horse'), { x: 520, y: 640, w: 400, from: 'fade' }); s.put('ch', s.A.chandelier({ size: 640 }), { x: 520, y: 200, w: 560, from: 'fade' }); s.put('i', stamp(s, 'INSURED'), { x: 520, y: 850, w: 360, z: 5 }); },
        on: { async drop(s) { await crash(s, 'rocking horse', 520, 'wool', 0.8); s.put('a', arrow(s), { x: 1010, y: 560, w: 170 }); s.put('p', s.A.coinStack({ n: 12, size: 200 }), { x: 1400, y: 460, w: 270 }); s.put('p2', words(s, '12 coins'), { x: 1400, y: 740 }); }, fake(s) { s.put('fk', stamp(s, 'FORGERY'), { x: 520, y: 330, w: 420, rotate: -5, z: 5 }); s.sound('pop'); } } },
      { say: 'Ana’s horse is a forgery. {stand} Standing, it pays nothing. {smash} Smashed, it pays twelve!', async show(s) { s.clear(); s.phone(ANA, 'insure-open'); await s.wait(500); await hold(s, ANA, 'text=Rocking horse', 4900, { y: 300 }); },
        on: { stand(s) { s.put('k1', piece(s, 'rocking horse'), { x: 360, y: 470, w: 400 }); s.put('k2', words(s, 'Standing: 0', '.small'), { x: 360, y: 830 }); }, smash(s) { s.put('k3', wreck(s, 'rocking horse', 'wool'), { x: 1560, y: 470, w: 400 }); s.put('k4', words(s, 'Smashed: 12', '.gold.small'), { x: 1560, y: 830 }); s.sound('good'); } } },
      { say: 'So Ana insures it, and hopes somebody smashes it.', hold: 3800, async show(s) { await taps(s, ANA, ['[aria-label="Insure the rocking horse"]']); await s.wait(300); await taps(s, ANA, ['text=Insure the rocking horse']); s.phone(ANA, 'insure-ana-signed-horse'); } },
    ] },

    { title: 'Who goes under the chandelier?', kicker: 'Round one', beats: [
      { say: 'Everybody secretly nominates somebody else’s piece. Ben picks the birdcage.', async show(s) { s.table('nominate-open'); s.phone(BEN, 'nominate-open'); await s.wait(2300); await taps(s, BEN, ['text=birdcage']); await s.wait(300); await taps(s, BEN, ['text=Nominate the birdcage']); s.phone(BEN, 'nominate-ben-birdcage'); } },
      { say: 'The two with the most votes are in danger: {under} Ana’s horse, and Cleo’s birdcage.', show(s) { s.hide(BEN); s.table('draw-pins'); stage(s, CENTRE, 1.4); }, on: { under(s) { s.table('draw-placed'); } } },
      { say: 'Now question the owners. They may lie!', show(s) { s.table('question-1'); } },
      { by: 'Dov', say: 'Ana, did you insure that horse?', gap: 250, show(s) { s.hide(); s.people({ seats: [DOV, ANA], step: 1080 }); s.put('h', piece(s, 'rocking horse'), { x: 960, y: 620, w: 520, from: 'fade' }); } },
      { by: 'Ana', say: 'No! Oh, please don’t hurt my horse!', gap: 300 },
      { say: 'Ana is acting. {ins} It is insured.', on: { ins(s) { s.put('i', stamp(s, 'INSURED'), { x: 960, y: 840, w: 400, z: 3 }); s.sound('pop'); } } },
      { by: 'Cleo', say: 'Please, not my birdcage!', gap: 300, show(s) { s.clear(); s.people({ seats: [DOV, CLEO], step: 1080 }); s.put('b', piece(s, 'birdcage'), { x: 960, y: 600, w: 460, from: 'fade' }); } },
      { say: 'Cleo means it. {un} It is not insured.', on: { un(s) { s.put('u', stamp(s, 'UNINSURED'), { x: 960, y: 840, w: 440, z: 3 }); s.sound('pop'); } } },
    ] },

    { title: 'Which rope would you pull?', kicker: 'Round one', beats: [
      { say: 'The other two, Ben and Dov, each secretly pull a rope.', show(s) { s.table('ropes-open'); stage(s, { x: 412, y: 340, w: 616, h: 500 }, 1.6); } },
      { say: 'Same rope? Only that piece falls. {two} Different ropes? Both fall!', show(s) { s.hide(); rigs(s, [CLEO, CLEO]); }, on: { two(s) { rigs(s, [ANA, CLEO]); } } },
      { say: 'Your rope pays you half the estimate, {but} but only if the piece is genuine and not insured.', show(s) { s.clear(); s.put('b', piece(s, 'birdcage'), { x: 380, y: 460, w: 420, from: 'fade' }); s.put('e', words(s, 'Estimate 6', '.small'), { x: 380, y: 820 }); s.put('ar', arrow(s), { x: 1270, y: 480, w: 150 }); s.put('c', s.A.coinStack({ n: 3, size: 200 }), { x: 1570, y: 440, w: 230 }); s.put('a', words(s, '3 for you', '.gold.small'), { x: 1570, y: 820 }); }, on: { but(s) { s.put('g', stamp(s, 'GENUINE'), { x: 890, y: 380, w: 420 }); s.put('n', stamp(s, 'UNINSURED'), { x: 890, y: 600, w: 420 }); s.sound('pop'); } } },
      { say: 'Ben knows the horse is a forgery, {pull} and smashes the birdcage.', hold: 4700, async show(s) { s.clear(); s.phone(BEN, 'ropes-open'); await s.wait(200); await hold(s, BEN, 'text=You sold the rocking horse: hold', 1500, { y: 700, travel: 380 }); }, on: { async pull(s) { await taps(s, BEN, ['.side:nth-child(2)', 'text=Smash the birdcage']); s.phone(BEN, 'ropes-ben-pulled-birdcage'); } } },
      { say: 'Dov believed Ana, and smashes the horse.', hold: 3400, async show(s) { s.phone(DOV, 'ropes-ben-pulled-birdcage'); await s.wait(700); await taps(s, DOV, ['.side:nth-child(1)', 'text=Smash the rocking horse']); } },
      { say: 'One pull each. {hush} Hold your breath…', hold: 5700, show(s) { s.hide(); s.table('fall-counts-one-each'); stage(s, CENTRE, 1.35); }, on: { async hush(s) { s.table('fall-hold'); await s.wait(1300); s.table('fall-crash-both'); await s.wait(2300); s.table('wreck-1-truth'); } } },
      { say: 'The horse: a forgery, {ins} but insured. {pay} Ana paid five, and collects twelve! Dov gets nothing. {next}', gap: 700, show(s) { stage(s, { x: 412, y: 130, w: 616, h: 720 }, 1.35); }, on: { next(s) { s.table('wreck-2-truth'); },  ins(s) { s.table('wreck-1-policy'); }, pay(s) { s.table('wreck-1-pay'); } } },
      { say: 'The birdcage: genuine, {ins} not insured. {pay} Half of six is three, for Ben. Cleo gets nothing.', on: { ins(s) { s.table('wreck-2-policy'); }, pay(s) { s.table('wreck-2-pay'); } } },
    ] },

    { title: 'Do you want yours smashed?', kicker: 'Quick check', beats: [
      { say: 'Genuine, but not insured? Beg them to spare it!', show(s) { check(s, 0, 'birdcage', 'GENUINE', 'UNINSURED', 'Spare it!'); } },
      { say: 'Genuine and insured? Relax.', show(s) { check(s, 1, 'riding boot', 'GENUINE', 'INSURED', 'Relax'); } },
      { say: 'A forgery, but insured? You want it smashed. But beg anyway!', show(s) { check(s, 2, 'rocking horse', 'FORGERY', 'INSURED', 'Smash it, please'); } },
    ] },

    { title: 'Can you buy a friend?', kicker: 'Example', beats: [
      { say: 'Round two. {lute} Dov’s lute is genuine, not insured, {boot} and in danger beside Cleo’s boot.', show(s) { s.table('round-2-question-dov'); stage(s, CENTRE, 1.4); }, on: { lute(s) { s.ring('table', { x: 480, y: 366, w: 172, h: 214 }); }, boot(s) { s.ring('table', { x: 784, y: 400, w: 176, h: 180 }); } } },
      { say: 'Your phone can send secret envelopes. So Dov bribes Ben: {coins} three coins, {note} to smash the riding boot.', hold: 6200, async show(s) { s.hide(); s.phone(DOV, 'round-2-question-dov'); await s.wait(300); await taps(s, DOV, ['text=Envelopes', '.seats .pick:nth-child(2)'], 60); for (let i = 0; i < 3; i++) await s.tap(DOV, '[aria-label="One more"]', { travel: i ? 60 : 380, after: 60 }); await s.wait(200); await taps(s, DOV, ['text=Smash the riding boot.']); await s.wait(300); await taps(s, DOV, ['text=Send 3 coins to Ben']); s.phone(DOV, 'round-2-envelope-dov-to-ben-3'); },
        on: { coins(s) { s.put('n1', s.A.coinStack({ n: 3, size: 200 }), { x: 400, y: 440, w: 260 }); s.put('n2', words(s, '3 coins', '.gold.small'), { x: 400, y: 800 }); }, note(s) { s.put('n3', piece(s, 'riding boot'), { x: 1520, y: 450, w: 420 }); s.put('n4', words(s, 'Smash the boot', '.small'), { x: 1520, y: 800 }); } } },
      { by: 'Ben', say: 'Consider it done, dear friend.', show(s) { s.clear(); s.hide(); s.people({ seats: [DOV, BEN], step: 1080 }); s.put('e', s.A.envelope({ state: 'sealed', seat: DOV, color: s.players[DOV].color, size: 220 }), { x: 700, y: 660, w: 260, from: 'fade' }); setTimeout(() => s.move('e', { x: 1180, ms: 900 }), 250); } },
      { say: 'But Ben smashes the lute anyway.', hold: 3400, async show(s) { s.clear(); s.phone(BEN, 'round-2-ropes-open'); await s.wait(800); await taps(s, BEN, ['.side:nth-child(1)']); await s.wait(200); await taps(s, BEN, ['text=Smash the lute']); s.phone(BEN, 'round-2-ropes-ben-pulled-lute'); } },
      { say: 'So does Ana. Same rope, so only the lute falls.', hold: 4500, async show(s) { s.hide(); s.table('round-2-fall-counts-two-none'); stage(s, CENTRE, 1.35); await s.wait(1700); s.table('round-2-fall-hold'); await s.wait(800); s.table('round-2-fall-crash-lute'); } },
      { by: 'Dov', say: 'Ben! We had a deal!', gap: 250, show(s) { s.hide(); s.people({ seats: [DOV, BEN], step: 1080 }); s.put('l', wreck(s, 'lute'), { x: 960, y: 620, w: 460, from: 'fade' }); } },
      { by: 'Ben', say: 'And I enjoyed it.' },
      { say: 'Five coins each for Ben and Ana, {bribe} and Ben keeps the bribe.', gap: 750, on: { bribe(s) { s.put('br', s.A.envelope({ state: 'sealed', seat: DOV, color: s.players[DOV].color, size: 220 }), { x: 1150, y: 200, w: 230 }); s.put('br2', s.h('div.mcl-hand', s.token(s.players[BEN], 44), 'Ben +3'), { x: 1150, y: 345, z: 2 }); s.sound('pop'); } }, show(s) { s.clear(); s.table('round-2-wreck-pay'); stage(s, { x: 412, y: 130, w: 616, h: 720 }, 1.35); } },
    ] },

    { title: 'Who is the richest?', beats: [
      { say: 'After round three, forgeries pay nothing, {swan} and genuine pieces pay in full.', show(s) { s.table('value-bust-forgery'); stage(s, { x: 412, y: 300, w: 616, h: 540 }, 1.6); }, on: { swan(s) { s.table('value-swan-genuine'); } } },
      { say: 'Add your coins. {ben} Ben has thirty-four, plus sixteen in treasure. {win} Fifty! Ben wins.', show(s) { stage(s, { x: 412, y: 60, w: 616, h: 800 }, 1.35); s.table('purses'); }, on: { ben(s) { s.table('results'); sides(s, false); s.look('table', { x: 1030, y: 66, w: 400, h: 400 }, { zoom: 2.1 }); }, win(s) { stage(s, { x: 412, y: 200, w: 616, h: 600 }, 1.5); s.sound('good'); } } },
    ] },

    { title: 'Remember three things', beats: [
      { say: 'One: at the end, only genuine pieces pay.', show(s) { s.list('Remember three things', ['At the end, only genuine pieces pay.']); s.sound('pop'); } },
      { say: 'Two: insure what you would miss, or a forgery you want smashed.', show(s) { s.list('Remember three things', ['', 'Insure what you would miss, or a forgery you want smashed.']); s.sound('pop'); } },
      { say: 'Three: smash what is genuine and not insured.', show(s) { s.list('Remember three things', ['', '', 'Smash what is genuine and not insured.']); s.sound('pop'); } },
      { say: 'Good luck, and mind the chandelier!', hold: 3000, show(s) { s.clear(); s.put('ch', s.A.chandelier({ size: 640 }), { x: 960, y: 330, w: 820, from: 'drop' }); s.put('t', s.A.title({ size: 700 }), { x: 960, y: 770, w: 760, from: 'up' }); s.sound('end'); } },
    ] },
  ],
};

// A brisk evening: short pauses, except at the end of a chapter
for (const c of film.chapters) c.beats.forEach((b, i) => { if (b.gap == null && i < c.beats.length - 1) b.gap = 170; });
for (const c of film.chapters.slice(1)) c.card = 1400;
export default film;

const arrow = (s) => s.svg('<path d="M4 24H70V6L116 40L70 74V56H4Z" fill="#FFE7A6" stroke="#081614" stroke-width="5" stroke-linejoin="round"/>', '0 0 120 80');
// The hanging chandelier 'ch' comes down on the piece 't'
async function crash(s, short, x, kind = 'shards', k = 1) {
  s.move('ch', { y: 600, ms: 260, ease: 'cubic-bezier(.5,0,.9,.4)' }); await s.wait(250); s.sound('thud'); s.drop('ch', true); s.drop('t', true);
  s.put('w', wreck(s, short, kind), { x, y: 610, w: 480 * k }); s.put('cw', s.A.chandelierWreck({ size: 640 }), { x, y: 760, w: 860 * k }); s.sound('bad');
}
// Two pieces, two ropes, and the hands of Ben and Dov on them: what falls?
function rigs(s, [ben, dov]) {
  s.clear();
  [[ANA, 'rocking horse', 'wool', 560], [CLEO, 'birdcage', 'shards', 1360]].forEach(([owner, short, kind, x]) => {
    const who = [BEN, DOV].filter((p) => (p === BEN ? ben : dov) === owner);
    s.put('r' + owner, s.A.rope({ w: 60, h: 420, tassel: true }), { x: x + 250, y: 270, w: 60, from: 'fade' });
    s.put('p' + owner, piece(s, short), { x, y: 640, w: 400, from: 'fade' });
    who.forEach((p, i) => setTimeout(() => s.put('h' + p, s.h('div.mcl-hand', s.token(s.players[p], 44), s.names[p]), { x: x + 250, y: 270 + 90 * i, from: 'pop' }), 200 + 250 * i));
    if (who.length) setTimeout(() => { s.drop('p' + owner, true); s.put('w' + owner, wreck(s, short, kind), { x, y: 640, w: 440 }); s.sound('thud'); }, 1200);
  });
}
// The three cards of the quick check
function check(s, i, short, truth, policy, verdict) {
  s.put('k' + i, s.h('div.mcl-check', s.h('div.pic', piece(s, short)), stamp(s, truth), stamp(s, policy), s.h('b', verdict)), { x: 380 + 580 * i, y: 500, w: 530, from: 'up' });
  s.sound('pop');
}
