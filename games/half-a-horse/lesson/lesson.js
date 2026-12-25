// How to play Half a Horse. Words, pictures and example rounds; see tools/video/GUIDE.md
const beast = (s, id, kind, o, at) => s.put(id, s.A.beast({ kind, ...o }), at);
const tap = async (s, seat, list) => { for (const x of list) await s.tap(seat, x, { travel: 380, after: 60 }); };
// A large paper beside a phone, for what is too small on it
const paper = (s, id, cls, parts, at) => s.put(id, s.h('div.hl-note', { class: cls }, ...parts), { w: 400, over: true, ...at });
const deal = (s, id, good, said, took, x) => paper(s, id, good ? 'good' : 'bad', [s.h('small', 'Promised'), s.h('b', String(said)), s.h('hr'), s.h('small', 'Really chose'), s.h('b.now', String(took))], { x, y: 480, w: 320 });
const board = { x: 470, y: 218, w: 500, h: 500 }; // the camera on one animal: its sign above, its two names below
const column = (n) => ({ x: 62 + 223 * n, y: 235, w: 200, h: 295 }); // one costume on the rail with its two names
export default {
  theme: { font: "Rockwell,'American Typewriter',Georgia,serif" },
  backdrop: (s) => s.A.backdrop({ scene: 'heath' }),
  avatar: (seat, s) => s.A.actor({ seat, mood: 'smile' }),
  chapters: [
    { title: 'The aim', beats: [
      { say: 'This is Half a Horse. You are all actors in a very cheap theatre.', show(s) { s.cover(); } },
      { say: 'But you are only ever half of an animal.', show(s) { s.clear(); s.put('front', s.A.half({ kind: 'horse', part: 'front', player: 0 }), { x: 1130, y: 500, w: 500, from: 'right' }); } },
      { say: 'To score, you need somebody to be the other half.', show(s) { s.put('rear', s.A.half({ kind: 'horse', part: 'rear', player: 2 }), { x: 330, y: 500, w: 485, from: 'left' }); } },
      { say: 'Do it well, and you both get applause: your points. After eight scenes, the most applause wins.', async show(s) { s.move('rear', { x: 790 }); s.move('front', { x: 1110 }); await s.wait(650); s.drop('rear', true); s.drop('front', true); beast(s, 'whole', 'horse', { front: 0, rear: 2 }, { x: 960, y: 500, w: 860, from: 'fade' }); s.sound('good'); } },
    ] },
    { card: 1350, title: 'Costume, strut and seam', beats: [
      { say: 'You share one costume with each of the other players.', show(s) { s.table('s1-talk'); } },
      { say: 'Ana shares the camel with Cleo, {cow} the cow with Ben, {croc} and the crocodile with Dov.', show(s) { s.ring('table', column(1)); },
        on: { cow(s) { s.ring('table', column(2)); }, croc(s) { s.ring('table', column(4)); } } },
      { say: 'On stage, you show off. That is your strut, {row} from one to five. It is also {pts} the points you hope to get.', show(s) { s.hide(); s.big('Your strut', null, { y: 170 }); }, on: { row(s) { [1, 2, 3, 4, 5].forEach((n, i) => { s.put('st' + n, s.h('div.hl-strut', s.A.strutIcon({ n }), s.h('b', String(n))), { x: 320 + 320 * i, y: 560, w: 280 }); }); s.sound('pop'); }, pts(s) { s.put('pts', 'Strut 4 and hold: 4 points', { y: 830, scale: 1.4 }); s.move('st4', { scale: 1.12, ms: 300 }); } } },
      { say: 'But every costume has a seam. {six} The camel’s is six. If your two struts together go over six, it rips.', async show(s) { s.clear(); s.table('s1-talk'); s.look('table', { x: 270, y: 180, w: 250, h: 480 }, { zoom: 1.7 }); }, on: { six(s) { s.ring('table', { x: 285, y: 528, w: 200, h: 42 }, { pad: 4 }); } } },
    ] },
    { card: 1350, title: 'A scene, step by step', beats: [
      { say: 'First, you talk. Out loud. Find a partner, and agree on your struts.', show(s) { s.people(); } },
      { by: 'Ana', say: 'Cleo! Share the camel with me. We both strut three.' },
      { by: 'Cleo', say: 'Three each. Deal.' },
      { by: 'Dov', say: 'Ben, the moose! I strut four, you strut two.' },
      { by: 'Ben', say: 'Only two? Fine. I promise.' },
      { say: 'Next, everyone sends one secret note. {note} Ana writes to Cleo: three each.', hold: 5600, async show(s) { s.clear(); s.phone(0, 's1-notes'); await s.wait(1100); await tap(s, 0, ['text=Camel', '[aria-label="I strut 3"]', '[aria-label="You strut 3"]', 'text=Post it']); s.phone(0, 's1-ana-posted'); },
        on: { note(s) { paper(s, 'note', '', [s.h('small', 'Ana to Cleo'), 'The camel.', s.h('br'), 'I strut 3,', s.h('br'), 'you strut 3.'], { x: 1430, y: 480, from: 'right' }); } } },
      { say: 'But a note is only a promise. You are allowed to lie.', show(s) { s.phone(2, 's1-orders'); s.move('note', { x: 1660 }); s.ring(2, '.hp-mail', 'Ana’s note'); } },
      { say: 'Now you choose for real, in secret: one costume, one strut. {ana} Ana keeps the promise: three.', hold: 5200, async show(s) { s.drop('note'); s.hide(); s.phone(0, 's1-orders'); s.phone(1, 's1-orders'); await s.wait(1400); await tap(s, 0, ['text=Camel', '[aria-label="My strut 3"]']); await s.wait(1000); await tap(s, 0, ['text=Lock in']); s.phone(0, 's1-locked-0'); }, on: { ana(s) { deal(s, 'dealA', true, 3, 3, 290); s.sound('pop'); } } },
      { say: 'Ben promised Dov two. {ben} But Ben gets greedy, and takes three.', hold: 5200, show(s) { s.ring(1, '.hp-mail', 'The deal: 2'); }, on: { async ben(s) { await tap(s, 1, ['text=Moose', '[aria-label="My strut 3"]']); deal(s, 'dealB', false, 2, 3, 1630); s.sound('bad'); await s.wait(800); await tap(s, 1, ['text=Lock in']); s.phone(1, 's1-locked-1'); } } },
    ] },
    { card: 1350, title: 'The curtain opens', beats: [
      { say: 'Everybody looks at the Mac. Who turned up?', hold: 2700, show(s) { s.table('s1-rise'); } },
      { say: 'Ben and Dov are both in the moose. Ana and Cleo are both in the camel.', hold: 4800, show(s) { s.table('s1-parade'); } },
      { say: 'First, the camel. Three and three make six, and its seam is six.', hold: 4200, show(s) { s.table('s1-strain1'); s.look('table', board, { zoom: 1.34 }); } },
      { say: 'It holds! You each score your own strut: three for Ana, three for Cleo.', hold: 3000, show(s) { s.table('s1-verdict1'); } },
      { say: 'Now the moose. Its seam is six too. Ben chose three, and Dov chose four.', hold: 4300, show(s) { s.table('s1-strain2'); } },
      { say: 'That makes seven. It rips! They both score nothing.', hold: 3400, show(s) { s.table('s1-verdict2'); } },
      { say: 'The biggest total that holds also gets Top Billing: two extra points each.', hold: 3000, show(s) { s.look('table'); s.table('s1-billing'); } },
    ] },
    { card: 1350, title: 'What changes next scene?', beats: [
      { say: 'From scene two, a card changes one small rule. The Mac explains it.', hold: 4200, show(s) { s.table('s2-card'); } },
      { say: 'And after two people wear a costume, it is mended for one scene. Nobody can use it.', async show(s) { s.table('s2-talk'); await s.wait(1300); s.ring('table', 'text=Being mended', { n: 0, pad: 14 }); s.ring('table', 'text=Being mended', { n: 1, pad: 14 }); } },
      { say: 'So Ana has to charm somebody new. {seams} And look: every seam has changed.', show(s) { s.phone(0, 's2-talk'); s.ring(0, '.hp-peg', { n: 0 }); }, on: { seams(s) { s.ring('table', { x: 62, y: 528, w: 1315, h: 42 }, { pad: 4 }); } } },
    ] },
    { card: 1350, title: 'What if your partner doesn’t come?', kicker: 'Example', beats: [
      { by: 'Ben', say: 'Ana, the cow! Just you and me. I promise.', show(s) { s.people(); } },
      { by: 'Ana', say: 'Lovely. See you in there.' },
      { by: 'Ben', say: 'Cleo, come closer. The horse. Three each?' },
      { say: 'But Ben can only wear one costume, {horse} and takes the horse.', hold: 4900, async show(s) { s.clear(); s.phone(1, 's2-orders'); await s.wait(700); await tap(s, 1, ['text=Horse', '[aria-label="My strut 3"]']); await s.wait(500); await tap(s, 1, ['text=Lock in']); }, on: { horse(s) { deal(s, 'dealC', false, 'Cow', 'Horse', 1380); s.sound('bad'); } } },
      { say: 'So Ana is half a cow, all alone. Dov is alone too. Both score nothing.', hold: 4700, show(s) { s.drop('dealC', true); s.hide(); s.table('s2-loners'); s.look('table', { x: 463, y: 218, w: 500, h: 500 }, { zoom: 1.34 }); } },
      { say: 'But whoever is alone gets a tomato to throw later. And Ana will remember this.', show(s) { s.look('table', { x: 330, y: 400, w: 200, h: 400 }, { zoom: 2.1 }); s.put('tom', s.A.tomato({ size: 300 }), { x: 1420, y: 430, w: 360, from: 'drop', over: true }); s.sound('thud'); } },
    ] },
    { card: 1350, title: 'What are tomatoes for?', kicker: 'Example', beats: [
      { say: 'Revenge! While choosing, you can throw it at somebody else’s costume. {aim} Ana aims at the moose.', async show(s) { s.phone(0, 's3-orders'); await s.wait(700); await tap(s, 0, ['text=Cow', '[aria-label="My strut 2"]']); s.ring(0, '.hp-aims'); },
        on: { async aim(s) { await tap(s, 0, ['[aria-label="Throw at the Moose"]']); await s.wait(500); await tap(s, 0, ['text=Lock in']); s.phone(0, 's3-locked-0'); } } },
      { say: 'Ben and Dov are in the moose. Four and four make eight, and the seam is eight.', hold: 4600, show(s) { s.hide(); s.table('s3-parade'); } },
      { say: 'Splat! A tomato makes the seam two weaker. {pull} Now it is only six. And eight is too much.', hold: 7500, show(s) { s.table('s3-tomatoes'); }, on: { pull(s) { s.table('s3-strain1'); s.look('table', board, { zoom: 1.34 }); } } },
      { say: 'It rips. Nothing for Ben and Dov, {two} and two points for Ana.', hold: 4000, show(s) { s.table('s3-verdict1'); }, on: { two(s) { paper(s, 'two', 'good', [s.h('small', 'Ana'), s.h('b.now', '+2')], { x: 440, y: 640, w: 230 }); s.sound('good'); } } },
    ] },
    { card: 1350, title: 'How it ends', beats: [
      { say: 'Costumes that hold grow famous. After eight scenes, that pays off.', hold: 4400, show(s) { s.table('call-lineup'); } },
      { say: 'The second most famous pays three points to both its owners.', hold: 4200, show(s) { s.table('call-second'); } },
      { say: 'The most famous one pays six.', hold: 3400, show(s) { s.table('call-first'); } },
      { say: 'And your phone hides a secret from the start: your patron. Ana’s is the horse.', show(s) { s.hide(); s.phone(0, 'intro'); s.ring(0, '.hp-patron', { stay: true }); } },
      { say: 'If your patron ends in the top two, you get five more points.' },
      { say: 'The horse came second. Five more for Ana! {end} And Ana wins.', hold: 6200, show(s) { s.clear(); s.hide(); s.table('patrons2-3'); }, on: { end(s) { s.table('end'); } } },
    ] },
    { card: 1350, title: 'Remember three things', beats: [
      { say: 'One: find a partner. Half an animal scores nothing.', show(s) { s.list('Remember three things', ['Find a partner. Half an animal scores nothing.']); s.sound('pop'); } },
      { say: 'Two: both struts together must not go over the seam.', show(s) { s.list('Remember three things', ['', 'Both struts together must not go over the seam.']); s.sound('pop'); } },
      { say: 'Three: a promise is only a promise.', show(s) { s.list('Remember three things', ['', '', 'A promise is only a promise.']); s.sound('pop'); } },
      { say: 'Now go and find your other half. Break a leg!', hold: 3400, show(s) { s.clear(); beast(s, 'bow', 'cow', { front: 1, rear: 3 }, { x: 960, y: 500, w: 880, from: 'up' }); s.sound('end'); } },
    ] },
  ],
};
