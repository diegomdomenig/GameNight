// The Cathedral of Saint Nobody: the private screen. A candle-lit note under the table, one question at a time.
// The view decides everything. Only unsent choices live here (draft), and they are kept while phase and round stay the same.
// Secrets (`me`, `truth`) are on the glass only while a finger is held down. No sounds: nobody may hear what somebody chose.
import * as A from './art.js';

const { C } = A;
const cap = (s) => s[0].toUpperCase() + s.slice(1);
const signed = (n) => (n > 0 ? '+' + n : n < 0 ? '\u2212' + -n : '0');
const coins = (n) => `${n} ${Math.abs(n) === 1 ? 'coin' : 'coins'}`;
const noun = (k) => (k === 'saint' ? 'saint statue' : k), many = (n, k) => `${n} ${noun(k)}${n === 1 ? '' : 's'}`; // storeys are named after saints too, so always say statue
const ORD = ['', '1st', '2nd', '3rd', '4th'];
const WISH = { sure: (n) => `It came true. ${n} coins are yours.`, now: () => 'True right now. Only the end counts.', open: () => 'Not yet. Only the end counts.', lost: () => 'Too late. It cannot come true any more.' };
const NO_PEEK = ['patron', 'portrait']; // the card is on the screen, or everything is public by now

// A slip of parchment with a hand-cut edge, as a nine-slice frame, so the ink stays the same weight at any size
function slip(fill, rule, edge = C.ink) {
  const line = (d, stroke, w, f = 'none') => `<path d="${d}" fill="${f}" stroke="${stroke}" stroke-width="${w}" stroke-linejoin="round"/>`;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="360" height="360" viewBox="0 0 120 120"><path d="M6 7H119V119H7Z" fill="#000" opacity=".5"/>`
    + line('M2 3.500Q16 1.500 30 2.500T60 3.600 90 2.200 115.500 3Q117 16 115.600 30T114.800 60 116 90 114.500 113.500Q104 115.200 90 113.600T60 114.500 30 113.200 2.600 114Q1.200 104 2.400 90T3 60 1.800 30 2 3.500Z', edge, 2.6, fill)
    + line('M7.500 8.500Q30 7.200 60 8.600T110.500 8Q109.400 40 110.300 60T109.600 108.500Q90 107.400 60 108.800T8 108.300Q8.800 80 7.800 60T7.500 8.500Z', rule, 1.2) + '</svg>';
  return `url("data:image/svg+xml,${encodeURIComponent(svg)}")`;
}
// Beaten metal or wax: a flat light on the upper left, a flat shade on the lower right
const leaf = (hi, lo) => `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 100" preserveAspectRatio="none"><path d="M0 0H118Q30 10 5 62L0 78Z" fill="${hi}" opacity=".8"/><path d="M160 0H200V100H0L2 91Q130 92 160 0Z" fill="${lo}" opacity=".3"/></svg>`)}")`;
const PAPERS = {
  '--slip': slip(C.parchHi, C.verm), '--gold-slip': slip(C.gold, C.goldDk), '--red-slip': slip(C.verm, C.goldHi), '--worn': slip('#A8966F', '#7d6c4a'), '--cloth': slip('#3A2B1E', '#8a7147', '#0d0906'),
  '--gold-leaf': leaf(C.goldHi, C.goldDk), '--red-leaf': leaf(C.vermHi, C.ink),
};

export function mount(root, api) {
  const { h, token, you } = api;
  let view = null, info = {}, sceneKey = '', paint = null, draftKey = '', draft = {}, busy = 0, dead = false;
  const player = (s) => (info.players || api.players)[s] || api.players[s];
  const name = (s) => player(s).name;
  const me = () => view.me;

  // ---------- the page: ground, one scene, the covered strip, and the peek that rises from it
  const scene = h('main.csn-scene'), under = h('div.csn-under', { hidden: true, role: 'status' });
  const strip = holdButton('button.csn-strip', () => openPeek(), closePeek, { 'aria-label': 'Hold to peek at your purse, patron and sacks' });
  const stripWord = h('b', 'Hold to peek'); let stripTimer = 0;
  strip.append(A.purse({ w: 40 }), h('span', stripWord, h('small', 'purse, patron, your sacks')));
  const ground = A.phoneGround({ color: api.players[you].color });
  const page = h('div.csn-page', { style: PAPERS }, h('div.csn-ground', ground), scene, under, strip);
  root.append(page);

  // ---------- small parts
  const say = (text, small) => h('header.csn-ask', h('h1', text), small && h('p', small));
  const note = (text) => h('p.csn-line', text);
  const lookUp = (text = 'Look up at the table.') => h('p.csn-up', A.manicule({ w: 46, dir: 'up', color: C.verm }), h('span', text));
  const picture = (n, o) => h('div.csn-picture', A.miniature(n, o));
  const button = (cls, onclick, ...kids) => h('button.csn-btn' + cls, { onclick }, ...kids);
  const who = (s, size = 22) => h('span.csn-who', token(player(s), size), h('span', name(s)));
  const label = (b, text, on = true) => { if (b.textContent !== text) b.textContent = text; b.disabled = !on; };

  // Send a move once. The lock opens again if the Mac refuses it, or shortly after, in case nothing changed.
  async function send(action, refused) {
    if (busy) return;
    const mine = busy = Date.now() + Math.random(), free = () => { if (busy === mine) busy = 0; };
    const r = await api.act({ phase: view.phase, ...action }); // `phase` stops a late tap from answering the next question
    if (dead) return;
    if (r && r.error) { free(); if (refused) refused(); if (paint) paint(); } else setTimeout(() => { free(); if (!dead && paint) paint(); }, 500);
  }

  // Something seen only while a finger is down. A slipped finger still counts as holding; leaving the page does not.
  function holdButton(spec, on, off, attrs) {
    let held = false, at = 0;
    const start = () => { if (held) return; held = true; at = performance.now(); b.classList.add('is-held'); on(); };
    const stop = () => { if (!held) return; held = false; b.classList.remove('is-held'); off(performance.now() - at); };
    const b = h(spec, { ...attrs,
      onpointerdown: (e) => { if (e.button) return; try { b.setPointerCapture(e.pointerId); } catch {} start(); },
      onpointerup: stop, onpointercancel: stop, onlostpointercapture: stop, onblur: stop, oncontextmenu: (e) => e.preventDefault(),
      onkeydown: (e) => { if ((e.key === ' ' || e.key === 'Enter') && !e.repeat) { e.preventDefault(); start(); } }, onkeyup: (e) => { if (e.key === ' ' || e.key === 'Enter') stop(); } });
    b.release = stop;
    return b;
  }

  // ---------- HOLD TO PEEK
  function openPeek() { if (!view || strip.hidden) return; under.replaceChildren(secrets()); under.hidden = false; }
  function closePeek(ms) { under.replaceChildren(); under.hidden = true; if (ms >= 250) return; stripWord.textContent = 'Keep your finger down'; clearTimeout(stripTimer); stripTimer = setTimeout(() => { stripWord.textContent = 'Hold to peek'; }, 2200); }
  const patronIndex = (p) => Math.max(0, A.PATRONS.findIndex((x) => x.name === p.name));
  function secrets() {
    const m = me(), r = view.rules;
    return h('div.csn-secrets',
      h('div.csn-money-in', A.purse({ w: 58, open: true, empty: m.purse <= 0 }), h('b', m.purse < 0 ? `You owe ${-m.purse}` : coins(m.purse)), h('span', m.purse < 0 ? 'paid at the end' : 'in your purse')),
      h('div.csn-boss', A.patron(patronIndex(m.patron), { w: 62 }), h('div', h('b', m.patron.name), h('span', `Ornaments now: ${signed(m.ornamentsNow)}`))),
      m.plaques.length > 0 && h('div.csn-names', h('span', `Your name is on ${m.plaques.length} ornament${m.plaques.length === 1 ? '' : 's'}`), h('b', signed(m.plaquesNow))),
      h('div.csn-tastes', m.standing.map((s) => h('div.' + s.mark, A.ornament(s.kind, { w: 52, mark: s.mark }), h('span', h('b', `${s.count} ${s.kind === 'saint' ? 'Statue' : s.name}${s.count === 1 ? '' : 's'}`), `${signed(s.worth)} each`)))),
      h('div.csn-wish', A.coin({ value: r.whimPay, w: 40 }), h('span', m.patron.whim, h('b', WISH[m.wish](r.whimPay)))),
      m.sacks.length > 0 && h('div.csn-mysacks', h('h2', 'Your sacks'), h('div', m.sacks.map((s) => h('span', h('i', s.round), A.pile(s.sack, { w: 28 }), h('small', s.sack))))),
      m.seen.length > 0 && h('div.csn-seen', h('h2', 'Sacks you opened'), m.seen.map((s) => h('p', h('i', s.round), h('span', `${name(s.target)}: `, h('b', s.truth), s.says && `. You said ${s.says}.`)))));
  }

  // ---------- pieces shared by the building phases
  const chips = (bribes) => bribes.map((b) => h('span.csn-chip' + (b.seat === you ? '.is-mine' : ''), { title: `${name(b.seat)} offers ${b.amount}` }, token(player(b.seat), 20), A.coin({ value: b.amount, w: 26 })));
  function tile(o, tap) {
    const worth = 'keeps' in o ? o.keeps : o.worth, row = h('span.csn-chips'), kids = [A.ornament(o.kind, { mark: o.mark, title: o.name }), h('span.csn-word' + (o.name.length > 9 ? '.is-long' : ''), h('b', o.name), h('small.' + (worth > 0 ? 'love' : worth < 0 ? 'loathe' : 'plain'), worth ? signed(worth) : 'worth 0')), row];
    const el = tap ? h('button.csn-tile', { onclick: () => tap(o.kind), 'aria-pressed': 'false' }, kids) : h('div.csn-tile.is-still', kids);
    let now = null;
    el.bribes = (list, total, empty = '') => { const s = JSON.stringify([list, total]); if (s === now) return; now = s; row.replaceChildren(...chips(list), ...(total && list.length > 1 ? [h('em', `= ${total}`)] : []), ...(list.length ? [] : [empty])); };
    el.pick = (on) => { el.classList.toggle('is-on', on); el.setAttribute('aria-pressed', on); };
    return el;
  }
  const tiles = (tap) => view.offers.map((o) => Object.assign(tile(o, tap), { kind: o.kind }));

  // ---------- one entry per phase: returns [key, () => [elements..., paint]]
  const watch = (n, text, small, o) => [`w:${n}:${text}:${small || ''}`, () => [h('div.csn-rest', picture(n, o), h('h1', text), small && note(small), lookUp())]];
  const readScreen = (doneText, n, title, small, go, o) => (view.ready ? watch(n, doneText, null, o) : ['read', () => {
    const b = button('.is-gold', () => { send({ type: 'ready' }); b.disabled = !!busy; }, go);
    return [h('div.csn-rest', picture(n, o), h('h1', title), small && note(small), lookUp()), b, () => { b.disabled = !!busy; }];
  }]);

  const SCENES = {
    patron() {
      if (view.ready) return watch('sealed', 'Look like someone with no opinion about goats.', 'Say what you like about your patron. Never show your phone.');
      return ['patron', () => {
        const p = me().patron, r = view.rules;
        const front = A.patronCard(patronIndex(p), { name: p.name, love: p.loves, loathe: p.loathes, line: p.line, whim: p.whim, lovePay: r.lovePay, loatheCost: r.loatheCost, whimPay: r.whimPay,
          title: `${p.name}. Loves ${p.loves.join('s and ')}s, plus ${r.lovePay} each. Hates ${p.loathes}s, minus ${r.loatheCost} each. Odd wish, plus ${r.whimPay}: ${p.whim}` });
        const turn = () => { draft.turned = true; draw(); };
        const ask = say(''), title = ask.firstChild, small = h('p.csn-line'), b = button('.is-gold', () => { if (draft.turned) { send({ type: 'ready' }); draw(); } else turn(); });
        const card = h('button.csn-card', { onclick: turn, 'aria-label': 'Turn your patron card over' }, h('span.csn-back', A.cardBack()), h('span.csn-front', front));
        const draw = () => {
          card.classList.toggle('is-turned', !!draft.turned); card.disabled = !!draft.turned;
          title.textContent = draft.turned ? 'You secretly work for' : 'Someone is paying you.';
          small.textContent = draft.turned ? `The odd wish pays ${r.whimPay} if it is true at the end. Only what still stands then counts.` : 'Tilt your phone away from the others first.';
          label(b, draft.turned ? 'I have read it' : 'Turn the card over', !busy);
        };
        return [ask, card, small, b, draw];
      }];
    },
    teach: () => readScreen('Waiting for the slow readers.', 'build', 'How to build badly.', 'The table explains it. All clear?', 'Got it'),
    round: () => (view.isMaster ? watch('important', 'You are the Master Builder.', 'Everyone loves you. It will not last.') : watch('haggle', `${name(view.master)} decides this storey.`, 'Be charming.')),

    haggle() {
      if (view.isMaster) return ['h:master', () => {
        const all = tiles();
        return [say('Look important.', 'Let them come to you. The coins become yours if you build it.'), h('div.csn-tiles.is-tall', all), lookUp('Eyes up. They want something.'),
          () => view.offers.forEach((o, i) => all[i].bribes(o.bribes, o.total, 'no offer yet'))];
      }];
      if (view.final && !draft.editing) return ['h:done:' + JSON.stringify(view.myBribe), () => {
        const b = view.myBribe;
        return [h('div.csn-rest', b ? picture('deal', { kind: b.kind, amount: b.amount }) : picture('needy', { seat: you, color: player(you).color }),
          h('h1', b ? `You offer ${b.amount} for the ${noun(b.kind)}.` : 'No offer from you.'), lookUp(`Now talk ${name(view.master)} into it.`)), button('', () => { draft.editing = true; render(view, info); }, 'Change my mind')];
      }];
      return ['h:offer', () => {
        if (!draft.kind && view.myBribe && !draft.touched) { draft.kind = view.myBribe.kind; draft.amount = view.myBribe.amount; }
        const can = view.limit > 0, all = tiles(can ? (k) => { draft.touched = true; draft.kind = k; paint(); } : null);
        const ask = say(can ? `Pay ${name(view.master)} to build what?` : `What should ${name(view.master)} build?`, [h('span', ' '), h('span', `Your name on it: +${view.rules.plaquePay} if it survives.`)]), small = ask.lastChild.firstChild;
        const money = Array.from({ length: view.limit }, (_, i) => h('button.csn-money', { onclick: () => { draft.touched = true; draft.amount = i + 1; paint(); }, 'aria-label': `Offer ${coins(i + 1)}` }, A.coin({ value: i + 1, w: 50 })));
        const offer = button('.is-gold', () => { const was = view.final; send({ type: 'setBribe', ornament: draft.kind, amount: draft.amount }); if (was) draft.changed = true; paint(); });
        const back = button('.is-small', () => { if (view.final) draft.changed = true; draft.touched = true; draft.kind = draft.amount = null; send({ type: 'withdrawBribe' }); paint(); }, 'Take it back');
        const done = button('.is-small', () => { if (view.final) { draft.editing = false; render(view, info); } else { draft.editing = draft.changed = false; send({ type: 'offerFinal' }); paint(); } });
        return [ask, h('div.csn-tiles', all), can ? h('div.csn-coins', money) : h('div.csn-empty', A.purse({ w: 62, open: true, empty: true }), h('span', 'Your purse is empty. Promise something instead.')), can && offer, h('div.csn-pair', back, done), () => {
          const b = view.myBribe, same = b && b.kind === draft.kind && b.amount === draft.amount;
          view.offers.forEach((o, i) => { all[i].bribes(o.bribes, 0, 'no offer yet'); all[i].pick(can && draft.kind === o.kind); });
          money.forEach((m, i) => { m.classList.toggle('is-on', draft.amount === i + 1); m.setAttribute('aria-pressed', draft.amount === i + 1); });
          small.textContent = view.woken ? 'Late offer! Answer, or tap \u201cI\u2019m done\u201d.' : draft.changed && !view.final ? 'Changed. Tap \u201cI\u2019m done\u201d again.' : 'You pay only if it is built.';
          label(offer, same ? `You offer ${b.amount} for the ${noun(b.kind)}` : !draft.kind ? 'Pick an ornament' : !draft.amount ? 'How many coins?' : `Offer ${draft.amount} for the ${noun(draft.kind)}`, !same && !!draft.kind && !!draft.amount && !busy);
          back.hidden = !b; back.disabled = !!busy; label(done, view.final ? 'Leave it as it is' : b ? 'I\u2019m done' : 'No offer, I\u2019m done', !busy); done.classList.toggle('is-gold', !!(same || !can));
        }];
      }];
    },

    build() {
      if (!view.isMaster) return watch('needy', `${name(view.master)} is deciding.`, 'Look needy.', { seat: you, color: player(you).color });
      return ['b', () => {
        draft.two = draft.two || [];
        const all = tiles((k) => { draft.two = draft.two.includes(k) ? draft.two.filter((x) => x !== k) : [...draft.two, k].slice(-2); paint(); });
        const b = button('.is-gold', () => { send({ type: 'build', a: draft.two[0], b: draft.two[1] }); paint(); });
        return [say('Which two will you build?', 'You keep every coin offered on them.'), h('div.csn-tiles.is-tall', all), b, () => {
          view.offers.forEach((o, i) => { all[i].bribes(o.bribes, o.total, 'no coins'); all[i].pick(draft.two.includes(o.kind)); });
          const sum = view.offers.filter((o) => draft.two.includes(o.kind)).reduce((n, o) => n + o.total, 0);
          label(b, draft.two.length < 2 ? (draft.two.length ? 'Pick one more' : 'Pick two') : `Build ${draft.two.map(noun).join(' + ')}, ${sum ? `take ${coins(sum)}` : 'for free'}`, draft.two.length === 2 && !busy);
        }];
      }];
    },
    storey: () => watch(view.paid ? 'haggle' : 'build', view.isMaster ? (view.paid ? `You were paid ${view.paid}.` : 'Nobody paid you.') : view.paid ? `You paid ${name(view.master)} ${-view.paid}.` : 'You paid nothing.', view.isMaster && !view.paid ? 'Built for love, then.' : view.nameOn ? `Your name is on the ${noun(view.nameOn)}: +${view.rules.plaquePay} if it survives.` : null),

    sacks() {
      if (view.sealed || draft.sent) return ['s:sealed', () => [h('div.csn-rest', picture('sealed'), h('h1', 'Sack sealed.'), note('Look innocent.'))]]; // the same for both, always
      return ['s', () => {
        const r = view.rules, born = performance.now();
        const choose = (side) => { if (busy || performance.now() - born < 350) return; send({ type: 'sack', side }, () => { draft.sent = false; render(view, info); }); draft.sent = true; render(view, info); };
        const one = (side) => { const sand = view.sides[side] === 'sand';
          return h('button.csn-choice', { onclick: () => choose(side) }, A.sack({ state: 'sealed' }), h('b', sand ? 'SAND' : 'MORTAR'), h('span', sand ? `+${r.sandPay} coins` : '0 coins'), h('span', sand ? '+1 crack' : 'no crack')); };
        return [say('What will you send?', [h('span', 'The sides are shuffled every round.'), h('span', 'Read first: one tap and it is gone.')]), h('div.csn-sacks', one('left'), one('right')), note([h('span', `All four mortar: ${r.miraclePay} coins each, ${r.miracleRepair} cracks mended.`), h('span', `${view.cracks ? `${view.cracks} ${view.cracks === 1 ? 'crack' : 'cracks'} so far` : 'No cracks yet'}. At ${view.collapseAt} the top falls.`)])];
      }];
    },
    reveal: () => watch('watch', 'Watch the sacks.', 'Shuffled, so nobody knows whose is whose.'),
    collapse: () => watch('standback', 'Stand well back.'),

    rubble() {
      if (!view.isMaster) return watch('standback', 'Stand well back.', `One more has to go. ${name(view.master)} decides.`);
      return ['r', () => {
        const list = view.choices, all = list.map((o) => { const t = tile(o, (k) => { draft.drop = k; paint(); }); t.lastChild.replaceChildren(...(o.donors.length ? [h('i', 'Plaque:'), ...o.donors.map((s) => token(player(s), 24))] : ['no name on it'])); return t; }), b = button('.is-red', () => { send({ type: 'rubble', ornament: draft.drop }); paint(); });
        return [say('Which one falls?', 'Tap the one you can live without.'), h('div.csn-tiles.is-two', all), b, () => {
          list.forEach((o, i) => { all[i].pick(draft.drop === o.kind); all[i].classList.toggle('is-falling', draft.drop === o.kind); });
          const keep = list.find((o) => o.kind !== draft.drop);
          label(b, !draft.drop ? 'Tap one' : `Drop the ${noun(draft.drop)}${keep ? `, keep the ${noun(keep.kind)}` : ''}`, !!draft.drop && !busy);
        }];
      }];
    },
    rubbleFall: () => watch('standback', 'Mind your heads.'),

    inspect() {
      if (!view.isMaster) return watch('breathe', `${name(view.master)} will open one sack.`, 'It could be yours. Breathe normally.');
      return ['i', () => [say('Whose sack will you open?', 'Only you will see what was in it.'), h('div.csn-people', view.targets.map((s) => person(s, () => send({ type: 'inspect', player: s })))), lookUp('Look at them first.')]];
    },
    declare() {
      if (!view.isMaster) return view.beingOpened ? watch('breathe', 'Your sack is being opened.', 'Breathe normally.') : watch('watch', `Watch ${name(view.master)}\u2019s face.`, `${name(view.target)}\u2019s sack is being opened.`);
      if (draft.told) return ['d:told', () => [h('div.csn-rest', picture('important'), h('h1', 'Keep a straight face.'), lookUp())]];
      return ['d', () => {
        const spot = h('span.csn-spot'), cover = () => spot.replaceChildren(A.sack({ state: 'sealed' }), h('b', 'Hold to look'));
        const look = holdButton('button.csn-look', () => { const t = view.truth; if (t) spot.replaceChildren(A.sack({ state: t }), h('b', `${name(view.target)} sent ${t.toUpperCase()}`)); },
          (ms) => { cover(); draft.looks = (draft.looks || 0) + 1; if (ms >= 300 || draft.looks > 1) draft.looked = true; if (paint) paint(); });
        look.append(spot); cover();
        const tell = (says) => button('.is-word', () => { look.release(); send({ type: 'declare', says }, () => { draft.told = false; render(view, info); }); draft.told = true; render(view, info); }, `I say ${says.toUpperCase()}`);
        const both = [tell('mortar'), tell('sand')], small = h('p.csn-line');
        return [say(`What did ${name(view.target)} send?`), look, small, h('div.csn-pair', both), () => { both.forEach((b) => { b.disabled = !draft.looked; }); small.textContent = draft.looked ? 'Say it aloud, then tap it. It need not be true.' : draft.looks ? 'Keep your finger down.' : 'Look first. Then tell the table.'; }];
      }];
    },
    announce: () => (view.isMaster ? watch('important', 'Keep a straight face.') : view.beingOpened ? watch('accuse', 'That was your sack.', 'Protest, whatever they said.', { color: player(you).color }) : watch('watch', `Do you believe ${name(view.master)}?`)),

    inquestTeach: () => readScreen('Look disappointed in everybody.', 'inquest', 'Somebody must be blamed.', 'The table explains how. All clear?', 'Got it'),
    talk() {
      if (view.ready) return watch('accuse', 'Ready to vote.', 'Keep arguing.', { color: player(you).color });
      return ['t', () => {
        const b = button('.is-gold', () => { send({ type: 'ready' }); paint(); }, 'I\u2019m ready to vote'), lines = arguments_();
        return [say('Eyes up. Accuse somebody.'), h('div.csn-rest.is-close', picture('accuse', { color: player(you).color }), lines.length > 0 && h('div.csn-lines', h('h2', lines.length > 1 ? 'Things you could say' : 'Something you could say'), lines.map((l) => h('p', '\u201c' + l + '\u201d')))), b, () => { b.disabled = !!busy; }];
      }];
    },
    vote() {
      if (view.voted || draft.cast) return ['v:cast', () => /* never the name: this stays open on the table until all four have voted */ [h('div.csn-rest', picture('disappointed'), h('h1', 'Vote cast.'), note('Look disappointed in them.'), lookUp())]];
      return ['v', () => {
        const all = view.targets.map((s) => person(s, () => { draft.blame = s; paint(); }, heard(s))), b = button('.is-red', () => { send({ type: 'vote', player: draft.blame }, () => { draft.cast = false; render(view, info); }); draft.cast = true; render(view, info); });
        return [say('Who sent the most sand?', [h('span', view.firstTrial ? 'Count from the very first storey.' : 'Count from the last trial.'), h('span', `Right: you get ${view.rules.guiltyFine}. Wrong: you pay ${view.rules.wrongfulFine}.`)]), h('div.csn-people', all), b, () => {
          view.targets.forEach((s, i) => { all[i].classList.toggle('is-on', draft.blame === s); all[i].setAttribute('aria-pressed', draft.blame === s); });
          label(b, draft.blame == null ? 'Tap a face' : `Blame ${name(draft.blame)}`, draft.blame != null && !busy);
        }];
      }];
    },
    verdict() {
      const c = view.change;
      if (c == null) return watch('disappointed', 'The votes are in.');
      const [line, small] = verdictLine(c);
      return ['x:' + c, () => [h('div.csn-rest', picture(c < 0 ? 'loss' : 'gain', { text: signed(c) }), h('h1', line), small && note(small), lookUp())]];
    },
    noSand: () => watch('disappointed', 'No sand was found.', 'The bishop is bitterly disappointed.'),
    payday: () => watch('emptypurse', 'Watch the table.', 'Count your chickens later.'),
    portrait() {
      const f = view.final, won = f.winners.includes(you);
      return ['p', () => {
        const line = (text, n) => h('p', h('span', text), h('b', n));
        return [h('div.csn-result', h('div.csn-faces', A.builder(you, { color: player(you).color, w: 118, halo: won, mood: won ? 'happy' : f.place === 4 ? 'worried' : 'calm' }), A.patron(patronIndex(me().patron), { w: 104 })),
          h('h1', won ? (f.shared ? 'You share the victory!' : 'You win!') : `You came ${ORD[f.place]}.`), h('p.csn-line', `${name(you)} ${f.title}`),
          h('div.csn-bill', line(f.purse < 0 ? 'Owed by your purse' : 'In your purse', signed(f.purse).replace('+', '')), ...f.loved.map((x) => line(many(x.count, x.kind), signed(x.coins))), line(many(f.loathed.count, f.loathed.kind), signed(f.loathed.coins)), line(many(f.plaques.count, 'name plaque'), signed(f.plaques.coins)),
            line(f.whim ? 'Odd wish: it came true' : 'Odd wish: alas, no', signed(f.whimCoins)), h('p.is-total', h('span', 'All told'), h('b', coins(f.total).replace('-', '\u2212')))),
          h('p.csn-line', f.lifetimeSand ? `Sand sent: ${f.lifetimeSand} ${f.lifetimeSand === 1 ? 'sack' : 'sacks'}. Deny everything.` : 'You never sent any sand. Nobody will believe you.'))];
      }];
    },
  };

  function person(s, tap, small) {
    return h('button.csn-person', { onclick: tap, 'aria-pressed': 'false' }, A.builder(s, { color: player(s).color }), h('span', who(s), small && h('small', small)));
  }
  // What the table has heard about somebody: public words only, and never as a fact
  function heard(s) { const x = view.said.filter((d) => d.target === s && d.says !== 'nothing').pop(); return x ? `${x.by === you ? 'You' : name(x.by)} said: ${x.says}` : 'nothing said about them'; }
  // Ready-made accusations for somebody who would rather not shout, from public announcements only
  function arguments_() {
    const out = [], said = view.said.filter((d) => d.says !== 'nothing').slice().reverse(), about = said.find((d) => d.target === you), other = said.find((d) => d.by !== you && d.target !== you);
    if (about) out.push(about.says === 'sand' ? `${name(about.by)} says I sent sand. What did ${name(about.by)} send?` : `${name(about.by)} looked in my sack: mortar. Who can beat that?`);
    if (other) out.push(`${name(other.by)}, you told us ${name(other.target)} sent ${other.says}. Still your story?`);
    if (!out.length) out.push(`${name((you + 1) % 4)}, look at me. What was in your last sack?`);
    return out;
  }
  function verdictLine(c) {
    const a = view.accused;
    if (view.outcome === 'tied') return ['Nobody agreed.', 'All four pay the church. It says thank you.'];
    if (view.outcome === 'guilty') return a === you ? ['They caught you.', 'Try to look surprised.'] : [`Thank you, ${name(a)}.`, 'Guilty, and you were not caught.'];
    if (a === you) return ['An apology, in cash.', 'Somebody else sent more sand than you.'];
    return c < 0 ? [`You blamed ${name(a)}.`, 'Somebody else sent more sand.'] : ['Nothing to pay.', `At least you did not blame ${name(a)}.`];
  }

  // ---------- drawing
  function render(v, i) {
    view = v; info = i || info;
    const now = v.phase + ':' + v.round;
    if (now !== draftKey) { draftKey = now; draft = {}; busy = 0; strip.release(); }
    strip.hidden = NO_PEEK.includes(v.phase) && !(v.phase === 'patron' && v.ready);
    const [key, make] = (SCENES[v.phase] || (() => watch('watch', 'Watch the table.')))();
    if (now + key !== sceneKey) {
      sceneKey = now + key;
      const made = make(); paint = typeof made[made.length - 1] === 'function' ? made.pop() : null;
      scene.className = 'csn-scene is-' + v.phase; scene.replaceChildren(...made.filter(Boolean)); page.classList.toggle('has-question', !!scene.querySelector('.csn-ask'));
      const st = root.parentElement; if (st) st.scrollTop = 0;
    }
    if (paint) paint();
    if (!under.hidden) under.replaceChildren(secrets());
  }
  const hide = () => { strip.release(); const l = scene.querySelector('.csn-look'); if (l) l.release(); };
  const away = () => { if (document.hidden) hide(); };
  document.addEventListener('visibilitychange', away); addEventListener('blur', hide);
  return { render, destroy() { dead = true; clearTimeout(stripTimer); document.removeEventListener('visibilitychange', away); removeEventListener('blur', hide); } };
}
