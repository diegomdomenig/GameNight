// Mind the Chandelier: the private screen. A programme held under the table.
// Nothing secret is ever put on the page until a finger is held down; it is taken off again when the finger lifts.
// The one exception is the buyer's letter, which the rules show for four seconds.
import * as A from './art.js';

const ORD = ['', 'first', 'second', 'third', 'last'];
const cap = (t) => t.charAt(0).toUpperCase() + t.slice(1);
const coins = (n) => (n === 1 ? '1 coin' : `${n} coins`);
const join = (list) => (list.length < 2 ? list.join('') : `${list.slice(0, -1).join(', ')} and ${list[list.length - 1]}`);

export function mount(root, api) {
  const { h, token, act, toast, players, you, sound } = api, me = players[you];
  let V = null, over = false, shown = '', page = null, moment = '';      // what is on screen now
  let pick = {}, draft = { to: null, amount: 0, note: null };           // choices nobody has seen yet
  let sheet = null, seen = 0, builtAt = 0, sentAt = 0, busy = false, armed = null, before = null, gone = '';
  const timers = new Set(), later = (fn, ms) => { const t = setTimeout(() => { timers.delete(t); fn(); }, ms); timers.add(t); return t; };

  // ---------- words ----------
  const name = (s) => players[s].name;
  const names = (list) => join(list.map((s) => (s === you ? 'you' : name(s))));
  const who = (s, size = 20) => h('span.who' + (name(s).length > 8 ? '.long' : ''), token(players[s], size), h('span', name(s)));
  const pc = (id) => V.pieces.find((p) => p.id === id);
  const the = (id) => 'the ' + pc(id).short;
  const own = (id) => V.owned.find((p) => p.id === id);
  // The truth this seat may know about a piece: its own, one it sold, or one it is about to sell
  const known = (id) => own(id) || V.sold.find((p) => p.id === id) || (V.myLot && V.myLot.piece === id ? { ...pc(id), truth: V.myLot.truth } : null);
  const secretOf = (id) => pc(id).kind === 'lot' && !!known(id);
  const pays = (p) => `${p.estimate} at the end if genuine, 0 if not`;

  // ---------- small parts ----------
  const art = (kind, o, cls) => h('div.art' + (cls ? '.' + cls : ''), A[kind](o));
  const pieceArt = (p, size) => A.piece({ ...p, size });
  const card = (p, state, size = 200) => h('div.card', A.card({ ...p, size, state: state || 'idle', seat: you, color: me.color }), h('span.plate', p.short));
  const ready = () => performance.now() - builtAt > 320; // a tap meant for the screen before must not press the button that replaced it
  const go = (label, fn, cls = '') => h('button.deco.go' + cls, { type: 'button', onclick: () => ready() && fn() }, h('span', label));
  async function send(action, done) {
    if (busy) return false;
    busy = true; sentAt = performance.now();
    const r = await act(action); busy = false;
    if (r && r.error) { sentAt = 0; return false; }
    if (done) done();
    return true;
  }
  // A second tap, only where one slip would hurt
  function sure(button, label, question, fn) {
    if (armed === button) { armed = null; return fn(); }
    armed = button; button.classList.add('armed'); button.firstChild.textContent = question;
    later(() => { if (armed === button) { armed = null; button.classList.remove('armed'); button.firstChild.textContent = label(); } }, 4000);
    return undefined;
  }
  const disarm = (button) => { if (armed === button) armed = null; button.classList.remove('armed'); };

  // ---------- hold to see ----------
  let note = null, pending = 0, holder = null;
  function closeNote() { clearTimeout(pending); pending = 0; holder = null; if (note) { note.remove(); note = null; } root.classList.remove('peeking'); }
  function openNote(el, build, y) {
    closeNote(); if (!el.isConnected) return; holder = el;
    const box = root.getBoundingClientRect(), low = (y - box.top) > box.height * 0.5; // never under the finger
    note = h('div.note.deco' + (low ? '.high' : '.low'), build()); root.append(note); root.classList.add('peeking');
  }
  // A quick tap is answered on the button itself, so that nothing gets covered
  function nudge(el) {
    const say = el.querySelector('small') || el.querySelector('span'), old = say && say.textContent; if (!say || el.classList.contains('nudged')) return;
    el.classList.add('nudged'); say.textContent = el.classList.contains('tab') ? 'Keep holding' : 'Keep your finger on it'; later(() => { el.classList.remove('nudged'); say.textContent = old; }, 1600);
  }
  function holdable(el, build, slow) {
    let at = 0;
    el.addEventListener('pointerdown', (e) => {
      if (e.button) return;
      at = performance.now(); const y = e.clientY;
      if (slow) { clearTimeout(pending); pending = setTimeout(() => openNote(el, build, y), 140); } else openNote(el, build, y);
    });
    el.addEventListener('pointerup', () => { if (at && performance.now() - at < 300) nudge(el); at = 0; });
    el.addEventListener('pointercancel', () => { at = 0; });
    el.addEventListener('contextmenu', (e) => e.preventDefault());
    return el;
  }
  const hold = (label, build) => holdable(h('button.hold', { type: 'button' }, A.icon({ name: 'eye', size: 28 }), h('span', label)), build);
  const hidden = () => { if (document.visibilityState !== 'visible') closeNote(); };
  addEventListener('pointerup', closeNote); addEventListener('pointercancel', closeNote);
  addEventListener('blur', closeNote); addEventListener('pagehide', closeNote); document.addEventListener('visibilitychange', hidden);

  // What a held finger shows about one piece. Same card, same ink, same places for both words.
  const facts = (rows) => h('dl.facts', rows.map(([a, b]) => [h('dt', a), h('dd', String(b))]));
  function pieceNote(id) {
    const p = pc(id), k = known(id), mine = own(id), e = p.estimate, real = k && k.truth === 'genuine';
    if (!k || !k.truth) return [art('letter', { size: 210 }, 'word'), h('p', 'The letter is still sealed.')];
    const parts = [art('letter', { word: k.truth, size: 210 }, 'word'), h('h3', cap(p.short))];
    if (!mine) {
      const sold = p.owner != null && p.owner !== you;
      parts.push(h('p', sold ? `You sold it to ${name(p.owner)} for ${p.price}.` : `Estimate ${e}. You have not sold it yet.`));
      return parts;
    }
    if (mine.insured == null && V.phase === 'insure') {
      parts.push(facts([['Survives to the end', real ? e : 0], ['Smashed, insured', e], ['Smashed, not insured', 0]]));
    } else if (mine.insured == null) {
      parts.push(facts([['Survives to the end', real ? e : 0]]));
    } else {
      const words = String(mine.consequence || '').match(/[^.]+\./g) || [];
      parts.push(facts([['Insured this round', mine.insured ? 'yes' : 'no'], ['Survives to the end', real ? e : 0], ['Smashed this round', mine.insured ? e : 0]]),
        h('p.mood', words.slice(2).join(' ').trim()));
    }
    return parts;
  }
  const truthHold = (id, label) => hold(label || `Hold to see if ${the(id)} is real`, () => pieceNote(id));

  // ---------- money ----------
  const MONEY = {
    sold: (x) => `Sold ${the(x.piece)} to ${name(x.seat)}`, bought: (x) => `Bought ${the(x.piece)} from ${name(x.seat)}`,
    premium: (x) => (x.piece ? `Second insurance, on ${the(x.piece)}` : 'Second insurance'), insurance: (x) => `Insurers paid for ${the(x.piece)}`,
    rope: () => 'Your rope paid', sent: (x) => `Envelopes to ${name(x.seat)}`, received: (x) => `Envelopes from ${name(x.seat)}`,
  };
  function moneyRows(round) {
    const rows = [];
    for (const x of V.ledger.filter((l) => l.round === round)) {
      const same = (x.why === 'sent' || x.why === 'received') && rows.find((r) => r.why === x.why && r.seat === x.seat);
      if (same) same.amount += x.amount; else rows.push({ ...x });
    }
    return rows.map((x) => { let text; try { text = MONEY[x.why](x); } catch { text = cap(x.why); } return [text, (x.amount > 0 ? '+' : '') + x.amount]; });
  }
  // the newest lines, and the older ones added up, so that the sum is always right
  const lately = (rows) => { if (rows.length <= 8) return rows; const old = rows.slice(0, -7).reduce((a, x) => a + Number(x[1]), 0); return [['Earlier this round', (old > 0 ? '+' : '') + old], ...rows.slice(-7)]; };
  const purseNote = () => [h('div.count', art('purse', { open: true, color: me.color, size: 104 }), h('div', h('b.big', V.coins), h('span', V.coins === 1 ? 'coin' : 'coins'))),
    ...(moneyRows(V.round).length ? [h('h3', 'This round'), facts(lately(moneyRows(V.round)))] : [])];
  function roundNote() {
    const rows = moneyRows(V.round), lines = [], paid = (why) => V.ledger.some((x) => x.round === V.round && x.why === why);
    if (V.pulled && !paid('rope')) {
      const p = pc(V.pulled);
      lines.push(`Your rope paid nothing: ${the(V.pulled)} ${p.state !== 'smashed' ? 'is still standing' : p.truth === 'forgery' ? 'was a forgery' : 'was insured'}.`);
    }
    if (before && before.round === V.round) {
      for (const p of before.owned) { const now = pc(p.id); if (now.state === 'smashed' && now.insured === false) lines.push(now.truth === 'genuine' ? `Your ${p.short} was genuine and not insured. It paid you nothing.` : `Your ${p.short} was a forgery, not insured. Nothing lost.`); }
      if (before.owned.some((p) => p.insured) && !paid('insurance')) lines.push('Your insurance was not needed. It ends now.');
    }
    return [h('div.count.small', h('b.big', V.coins), h('span', V.coins === 1 ? 'coin in your purse' : 'coins in your purse')), rows.length ? facts(rows) : h('p', 'No coins came or went this round.'), lines.slice(0, 3).map((t) => h('p.mood', t))];
  }

  // ---------- page shapes ----------
  // Each screen returns {el, update}; update runs on every render, so a choice in progress is never rebuilt.
  const make = (cls, head, sub, body, foot, update) => ({ update, el: h('section.page.' + cls, h('header.ask', h('h1', head), sub && h('p', sub)), h('div.body', body), foot && h('footer.foot', foot)) });
  const waitLine = (fallback) => { const p = h('p.wait'); return { el: p, update() { const list = V.waiting.filter((s) => s !== you); p.replaceChildren(A.icon({ name: 'lookup', size: 24 }), h('span' + (list.length > 1 ? '.two' : ''), list.length ? [h('span', `Waiting for ${names(list)}. `), h('span', 'Look up.')] : fallback || 'Look up at the table.')); } }; };
  function look(head, sub, picture, more, fallback) { const w = waitLine(fallback); return make('look', head, sub, [picture, more], w.el, w.update); }
  const scene = (kind, seat = you) => art('vignette', { kind, seat, color: players[seat].color, size: 340 }, 'scene');
  // After a choice: say it plainly for a moment, then cover it, because phones get put down on tables
  function sealed(head, sub, picture, choice, label) {
    const spot = h('div.chosen'), w = waitLine(), cover = () => spot.replaceChildren(hold(label, () => h('div.told', choice())));
    const left = 3600 - (performance.now() - sentAt);
    if (sentAt && left > 0) { spot.append(h('div.told.deco', choice())); later(() => { if (spot.isConnected) cover(); }, left); } else cover();
    return make('look.sealed', head, sub, [picture, spot], w.el, w.update);
  }
  // A big number with friendly buttons. Used for bids and for bribes.
  function counter(get, set, max, small, full = () => (max() ? `${max()} is all you can spend.` : 'Your purse is empty.')) {
    const num = h('output.num', { 'aria-live': 'polite' }), minus = h('button.deco.step', { type: 'button', 'aria-label': 'One less', onclick: () => change(get() - 1) }, A.icon({ name: 'minus', size: 26 })),
      plus = h('button.deco.step', { type: 'button', 'aria-label': 'One more', onclick: () => change(get() + 1) }, A.icon({ name: 'plus', size: 26 })),
      five = h('button.deco.step.word', { type: 'button', onclick: () => change(get() + 5) }, '+5'), clear = h('button.deco.step.word', { type: 'button', onclick: () => change(0) }, 'Clear');
    function change(n) { if (n > max()) toast(full()); set(Math.max(0, Math.min(max(), n))); }
    return { el: h('div.counter' + (small ? '.small' : ''), minus, num, plus, h('div.extra', clear, five)),
      paint() { const n = get(); num.replaceChildren(A.lettering({ text: String(n), size: small ? 38 : 74, tone: 'gold' })); num.setAttribute('aria-label', String(n)); minus.disabled = clear.disabled = n === 0; } };
  }
  const lotStrip = (p) => h('div.deco.strip', art('piece', { ...p, size: 84 }), h('div', h('b', p.name), h('span', pays(p))));
  const quote = (label, text) => h('blockquote.deco.quote', h('span', label), h('q', text));

  // ---------- one screen for every moment ----------
  const SCREENS = {
    intro() {
      const heir = pc('H' + you), top = h('div.duo', art('portrait', { seat: you, color: me.color, mood: 'smug', size: 160 }), h('div.duo-side', card(heir))), title = `${me.name} ${V.estate}`;
      if (V.ready) return look(title, 'You are ready. Look up at the table.', top, null, 'Waiting for the other families.');
      return make('intro', title, `You have 20 coins and one real heirloom: ${heir.name}.`, top, go('Ready', () => send({ type: 'ready' })));
    },
    deal() {
      const p = pc(V.yourLot.piece);
      return make('lot', `You sell the ${p.short}`, `Estimate ${p.estimate}. You go ${ORD[V.yourLot.order]}. Two of the four are forgeries.`, [card(p)], truthHold(p.id, 'Hold to see if it is real'));
    },
    pitch() {
      if (V.selling) {
        const p = pc(V.yourLot.piece);
        return make('lot.selling', `Sell the ${p.short}!`, 'Out loud. Any lie will do.', [card(p), quote('Stuck? Read this out', V.yourLot.line)],
          [truthHold(p.id, 'Hold to see if it is real'), go('Done talking', () => send({ type: 'donePitch' }))]);
      }
      const p = pc(V.lot);
      return look(`Is ${name(V.seller)} lying?`, 'Two of the four are forgeries. Heckle politely.', h('div.duo', art('portrait', { seat: V.seller, color: players[V.seller].color, size: 160 }), h('div.duo-side', card(p))), null, `Look up at ${name(V.seller)}.`);
    },
    bid() {
      const p = pc(V.lot);
      if (V.role === 'seller') return look('They are deciding', 'Look confident.', card(p), truthHold(p.id, 'Hold to see if it is real'));
      if (V.locked != null) return sealed('Bid sealed', 'Look innocent.', art('envelope', { state: 'sealed', seat: you, color: me.color, size: 210 }), () => [V.locked ? art('priceTag', { value: V.locked, size: 84 }) : null, h('b', V.locked ? `You bid ${V.locked} for ${the(p.id)}` : `You bid nothing for ${the(p.id)}`)], 'Hold to see your bid');
      if (pick.bid == null) pick.bid = 0;
      const label = () => (pick.bid ? `Bid ${pick.bid}` : 'Bid nothing'), c = counter(() => pick.bid, (n) => { pick.bid = n; paint(); }, () => V.max);
      const button = go(label(), () => { const fire = () => send({ type: 'bid', amount: pick.bid });
        if (!pick.bid) return sure(button, label, 'Tap again to bid nothing', fire);
        return pick.bid > p.estimate ? sure(button, label, `${pick.bid} for a ${p.estimate}? Tap again`, fire) : fire(); });
      function paint() { c.paint(); disarm(button); button.firstChild.textContent = label(); }
      paint();
      return make('bid', 'What will you pay?', null, [lotStrip(p), c.el, hold('Hold to count your coins', purseNote)], button);
    },
    tie() {
      if (V.seller === you) return make('tie', 'Who gets it?', `They ${V.tied.length > 2 ? 'all' : 'both'} offer ${V.price}. Choose your victim.`, V.tied.map((s) => h('button.deco.person', { type: 'button', onclick: () => ready() && send({ type: 'chooseBuyer', seat: s }) }, art('portrait', { seat: s, color: players[s].color, size: 92 }), h('span', 'Sell to', who(s, 24)))), null);
      const mine = V.tied.includes(you);
      return look(mine ? 'You are tied' : 'It is a tie', mine ? `${name(V.seller)} decides. Be charming.` : `${name(V.seller)} picks between ${names(V.tied)}.`, scene('face', V.seller));
    },
    sold() {
      const { piece, seller, buyer, price, unsold } = V.sale, p = pc(piece), at = moment;
      if (gone !== at) { later(() => { if (moment !== at) return; gone = at; shown = ''; render(V, { over }); }, 1300); return look('Going, going...', 'Listen for the gavel.', card(p)); } // the table tells it first
      const [head, sub] = unsold ? (seller === you ? ['Not one bid', `You keep the ${p.short}.`] : ['Not one bid', `${name(seller)} is stuck with it.`])
        : buyer === you ? ['It is yours', `You pay ${price}. The truth is coming.`] : seller === you ? ['Sold!', `${name(buyer)} pays you ${price}.`] : ['Not yours', 'You keep your coins.'];
      return look(head, sub, card(p));
    },
    letter() {
      if (!V.letter) return look(`Watch ${name(V.buyer)}`, 'Not your phone.', scene('face', V.buyer), null, `Look at ${name(V.buyer)}'s face.`);
      const p = pc(V.letter.piece), open = V.stage === 'open';
      const [head, sub] = V.stage === 'sealed' ? ['The truth has arrived', `You paid ${V.letter.price} for the ${p.short}. Everyone is watching.`] : open ? ['Keep your face still', 'Everyone is watching.'] : ['Keep your face still', 'You can look again under Pieces.'];
      return make('letter', head, sub, [art('letter', { word: open ? V.letter.truth : null, size: 340 }, 'letter-art')], V.stage === 'sealed' ? go('Open the letter', () => send({ type: 'openLetter' })) : h('p.wait', h('span', open ? 'It folds shut by itself.' : 'Say nothing.')));
    },
    insure() {
      if (!V.allowed) return look('You own nothing', 'How freeing.', scene('quill'));
      if (V.locked) return sealed('Insured', 'For this round only.', art('ledger', { state: 'signed', seat: you, color: me.color, size: 200 }), () => [h('div.pair', V.locked.map((id) => art('piece', { ...pc(id), size: 74 }))), h('b', `You insured ${join(V.locked.map(the))}`)], 'Hold to see what you insured');
      pick.ticks = (pick.ticks || []).filter((id) => own(id));
      const rows = V.owned.map((p) => {
        const box = h('button.deco.tick', { type: 'button', onclick: () => {
          const t = pick.ticks;
          if (t.includes(p.id)) pick.ticks = t.filter((x) => x !== p.id);
          else if (t.length < V.allowed) { if (t.length && V.coins < V.premium) return toast(`A second one costs ${V.premium} coins, and you do not have them.`); pick.ticks = [...t, p.id]; }
          else pick.ticks = V.allowed === 1 ? [p.id] : [t[0], p.id];
          paint();
        } });
        return { id: p.id, box, el: h('div.row', holdable(h('button.deco.info', { type: 'button' }, art('piece', { ...p, size: 54 }), h('span', h('b', cap(p.short)), h('small', `Estimate ${p.estimate}`)), A.icon({ name: 'eye', size: 24 })), () => pieceNote(p.id), true), box) };
      });
      const button = go('', () => { if (pick.ticks.length) send({ type: 'insure', pieces: pick.ticks }); });
      function paint() {
        for (const r of rows) { const i = pick.ticks.indexOf(r.id); r.box.classList.toggle('on', i >= 0); r.box.setAttribute('aria-pressed', i >= 0);
          r.box.replaceChildren(A.icon({ name: 'shield', size: 28 }), h('span', i < 0 ? (pick.ticks.length && V.allowed > 1 ? `${V.premium} coins` : 'Free') : i ? `${V.premium} coins` : 'Free')); r.box.setAttribute('aria-label', `Insure ${the(r.id)}`); }
        button.disabled = !pick.ticks.length;
        button.firstChild.textContent = !pick.ticks.length ? 'Tick a piece' : pick.ticks.length > 1 ? `Insure both for ${V.premium} coins` : `Insure ${the(pick.ticks[0])}`;
      }
      paint();
      return make('insure', 'What do you insure?', V.allowed > 1 ? `The first is free, a second costs ${V.premium}. Smashed this round? You get its full estimate.` : 'It is free. Smashed this round? You get its full estimate.',
        h('div.list', rows.map((r) => r.el), h('p.hint', 'Hold a piece to see if it is real. Insure a treasure you would miss, or a forgery you hope they smash.'), rows.length < 3 && art('vignette', { kind: 'quill', seat: you, color: me.color, size: 300 }, 'filler')), button,
        () => { if (pick.ticks.length > 1 && V.coins < V.premium) { pick.ticks = pick.ticks.slice(0, 1); paint(); } });
    },
    nominate() {
      if (V.locked) return sealed('Nominated', 'Blame someone else.', art('seal', { seat: you, color: me.color, size: 150 }), () => [art('piece', { ...pc(V.locked), size: 92 }), h('b', `You nominated ${the(V.locked)}`)], 'Hold to see your choice');
      if (!V.targets.length) return look('Nothing to nominate', 'You own every piece in the room.', scene('wait'));
      if (!V.targets.includes(pick.piece)) pick.piece = null;
      const tiles = new Map(), about = h('div.about'), button = go('', () => pick.piece && send({ type: 'nominate', piece: pick.piece }));
      const of = (s) => V.targets.filter((id) => pc(id).owner === s), order = [1, 2, 3].map((k) => (you + k) % 4).filter((s) => of(s).length);
      const solo = order.find((s) => of(s).length === 1 && name(s).length < 6), trio = order.find((s) => of(s).length === 3), pair = solo != null && trio != null; // one piece fits beside three
      if (pair) order.sort((a, b) => (b === trio) - (a === trio) || (b === solo) - (a === solo));
      const groups = order.map((s) => { const list = of(s), n = pair && (s === solo || s === trio) ? list.length : list.length < 3 ? 2 : 4;
        return h('div.group', { style: { '--n': n, gridColumn: `span ${n}` } }, h('div.whose', who(s, 22)), h('div.tiles', list.map((id) => { const p = pc(id), t = h('button.deco.tile', { type: 'button', onclick: () => { pick.piece = id; paint(); } }, pieceArt(p, 62), h('span.value', p.estimate), h('span.plate', p.short)); tiles.set(id, t); return t; }))); });
      let half = false, rows = 0; // how many rows of pieces the screen must hold
      for (const s of order) { const n = of(s).length; if (pair && s === solo) continue; if (n > 2) { rows += Math.ceil(n / 4); half = false; } else if (half) half = false; else { rows++; half = true; } }
      function paint() {
        tiles.forEach((t, id) => { t.classList.toggle('on', id === pick.piece); t.setAttribute('aria-pressed', id === pick.piece); });
        const p = pick.piece && pc(pick.piece); button.disabled = !p; button.firstChild.textContent = p ? `Nominate ${the(p.id)}` : 'Pick a piece';
        about.replaceChildren(...(!p ? [h('p', 'A rope pays best on something genuine and not insured.')] : secretOf(p.id) ? [truthHold(p.id, 'You sold this. Hold for the truth')]
          : [h('p', p.kind === 'heirloom' ? `Heirloom of ${name(p.owner)}. Certainly genuine.` : p.unsold ? `Nobody bid, so ${name(p.owner)} kept it.` : `Sold by ${name(p.seller)}. ${name(p.owner)} paid ${p.price}.`), p && V.pieces.filter((x) => x.state === 'standing' && x.owner === p.owner).length === 1 && h('p', 'Their only piece, so it is insured.')].filter(Boolean)));
      }
      paint();
      const ask = h('span', 'Which piece goes under the chandelier?'), list = h('div.list' + (rows < 3 && V.targets.length < 9 ? '.few' : '.many'), groups);
      requestAnimationFrame(() => { if (list.scrollHeight > list.clientHeight + 8) ask.textContent = 'Scroll down to see everybody\'s pieces.'; }); // on a small phone the last family may be out of sight
      return make('nominate', 'Put one in danger', ask, list, [about, button]);
    },
    draw: () => look('Look up', 'The nominations are in. Is it yours?', scene('lookup'), null, 'Mind the chandelier.'),
    question() {
      const { owner, pieces, index, of } = V.session, list = pieces.map(pc), title = join(list.map((p) => 'the ' + p.short)), voter = V.voters.includes(you);
      const rest = go('', () => send({ type: 'rest' }));
      (function wake() { // the others get ten seconds before the owner may stop
        const left = api.timeLeft(), wait = left == null ? 0 : left - V.restWhen; rest.disabled = wait > 0; rest.firstChild.textContent = wait > 0 ? 'Let them ask first' : 'I rest my case';
        if (wait > 0) later(() => { if (rest.isConnected) wake(); }, Math.max(150, Math.min(1000, wait + 50)));
      })();
      if (V.role === 'owner') return make('question.owner', 'Convince them', `They are asking about ${title}. You may lie.`, [h('div.cards', list.map((p) => card(p))), quote('You could say', V.excuse)],
        [h('div.holds', list.map((p) => truthHold(p.id, list.length > 1 ? `Hold: ${p.short}` : 'Hold for truth and consequences'))), rest]);
      const sold = list.filter((p) => secretOf(p.id));
      const role = voter ? `You pull a rope next. Is ${name(owner)} lying?` : of < 2 ? 'Join in. The others are listening.' : index ? `You are done. Now make ${title} sound tempting.` : 'Your turn is next. Make this one sound tempting.';
      return look(`Question ${name(owner)}`, role, h('div.cards', list.map((p) => card(p))), [V.suggestion && quote('Ask this', V.suggestion), ...sold.map((p) => truthHold(p.id, `You sold the ${p.short}: hold`))], `Look at ${name(owner)}, not your phone.`);
    },
    ropes() {
      if (V.role !== 'voter') { // the hint must stay true after the last envelope or the last coin has gone
        const bribe = () => `Your piece is up there, so the others pull. ${!(V.envelopes.left && V.envelopes.room && V.coins) ? 'Look calm.' : V.round === V.rounds ? 'Last chance to send a bribe.' : 'You can still send a bribe.'}`;
        const sub = h('span', bribe()), page = look('Out of your hands', sub, scene('rope')), wait = page.update;
        return { ...page, update() { wait(); if (sub.textContent !== bribe()) sub.textContent = bribe(); } };
      }
      const p2 = V.ropes.map((r) => ({ ...r, p: pc(r.piece) }));
      if (V.locked) return sealed('Rope pulled', 'Say nothing.', art('rope', { w: 56, h: 210, tassel: true }), () => [art('piece', { ...pc(V.locked), size: 92 }), h('b', `You chose to smash ${the(V.locked)}`)], 'Hold to see your choice');
      if (!V.threat.includes(pick.rope)) pick.rope = null;
      const button = go('', () => pick.rope && send({ type: 'pull', piece: pick.rope })), sides = p2.map((r) => {
        const face = h('div.face'), b = h('button.side', { type: 'button', onclick: () => { pick.rope = r.piece; paint(); } }, art('rope', { w: 34, h: 150, tassel: true }, 'cord'), face, who(r.owner, 20), h('span.pays', `Pays you ${r.pays} if ${V.single ? 'it falls, is ' : ''}genuine and not insured, else 0`));
        return { ...r, b, face }; });
      function paint() { for (const s of sides) { const on = s.piece === pick.rope; s.b.classList.toggle('on', on); s.b.setAttribute('aria-pressed', on); s.face.replaceChildren(card(s.p, on ? 'selected' : 'idle')); } button.disabled = !pick.rope; button.firstChild.textContent = pick.rope ? `Smash ${the(pick.rope)}` : 'Choose a rope'; }
      paint();
      const mine = V.ropes.filter((r) => r.truth && pc(r.piece).kind === 'lot');
      return make('ropes', 'Which one do you smash?', V.single ? 'Three of you pull. Only the most pulled piece falls.' : 'If you two disagree, both fall.', h('div.sides', sides.map((s) => s.b)), [...mine.map((r) => truthHold(r.piece, `You sold the ${pc(r.piece).short}: hold`)), button]);
    },
    fall: () => look('Eyes on the chandelier', 'Hold your breath.', scene('lookup')),
    wreckage: () => look('Eyes on the chandelier', 'Was it real? The table knows.', scene('lookup')),
    valuation: () => look('Look up', 'The gavel is telling the truth.', scene('lookup')),
    awards: () => look('Look up', 'Secrets are coming out.', scene('envelope')),
    purses: () => look('Look up', 'Purses are being emptied.', scene('wait')),
    roundEnd() {
      const last = V.round === V.rounds, money = hold('Hold to see your money', roundNote), w = waitLine('Waiting for the others.');
      const line = () => (V.envelopes.open && V.envelopes.left && V.envelopes.room && V.coins && !last ? 'Promised somebody coins? Send them now, or do not.' : last ? 'What was real all along?' : 'Look up. Who earned what?'), sub = h('span', line());
      return make('roundEnd', V.ready ? 'Ready' : last ? 'The last one has fallen' : `Round ${V.round} is over`, sub,
        [art('purse', { open: true, color: me.color, size: 210 }), money], V.ready ? w.el : go(last ? 'To the valuation' : 'Next round', () => send({ type: 'ready' })), () => { if (sub.textContent !== line()) sub.textContent = line(); if (V.ready) w.update(); });
    },
    results() {
      const f = V.final, sorted = V.purses.slice().sort((a, b) => a.place - b.place), won = V.winners.includes(you), worth = V.owned.slice().sort((a, b) => b.estimate - a.estimate);
      return make('results', won ? (V.winners.length > 1 ? 'You share the win' : 'You won') : `You came ${['', 'first', 'second', 'third', 'fourth'][f.place]}`, `${coins(f.coins)} and ${f.treasures} in treasures make ${f.total}.`, [
        h('div.duo', art('portrait', { seat: you, color: me.color, mood: won ? 'smug' : f.place === 4 ? 'shock' : 'glum', size: 160 }), h('ol.table', sorted.map((r) => h('li' + (r.seat === you ? '.me' : ''), who(r.seat, 20), h('b', r.total))))),
        worth.length ? h('div.deco.haul', h('h3', 'Still standing'), h('div.kept' + (worth.length > 3 ? '.lots' : ''), worth.map((p) => h('figure' + (p.truth === 'genuine' ? '' : '.fake'), art('piece', { ...p, size: worth.length > 3 ? 62 : worth.length < 3 ? 116 : 88 }), h('figcaption', h('b', p.truth === 'genuine' ? p.estimate : 0), h('span', p.short), p.truth !== 'genuine' && h('i', 'forgery')))))) : h('p.hint', 'Not one piece of yours is still standing.')], null);
    },
  };
  // What decides that a screen must be built afresh. Anything else is only updated in place.
  const signature = () => JSON.stringify([V.phase, V.round, V.lot, V.role, V.locked ?? null, V.stage, V.ready, V.selling, V.session && V.session.index, V.sale && V.sale.piece, V.phase === 'insure' && V.owned.map((p) => p.id), over]);

  // ---------- sheets: pieces and envelopes ----------
  const sheetBox = h('div.sheet', { hidden: true });
  function openSheet(kind) { if (sheet && sheet.kind === kind) return closeSheet(); closeNote(); sheet = { kind, ...(kind === 'pieces' ? piecesSheet() : envelopeSheet()) }; sheetBox.replaceChildren(sheet.el); sheetBox.hidden = false; main.inert = true; sheet.update && sheet.update(); bar(); return undefined; }
  function closeSheet() { sheet = null; sheetBox.hidden = true; sheetBox.replaceChildren(); main.inert = false; bar(); }
  const sheetTop = (title, sub) => h('header.sheet-top', h('div', h('h1', title), sub), h('button.deco.close', { type: 'button', 'aria-label': 'Close', onclick: closeSheet }, A.icon({ name: 'cross', size: 22 })));
  function piecesSheet() {
    const list = h('div.list'); let now = '';
    return { el: h('section.page.pieces', sheetTop('Your pieces', h('p', 'Hold one to see its secret.')), h('div.body', list)), update() {
      const sig = JSON.stringify([V.owned.map((p) => p.id), V.sold.map((p) => p.id + p.state), V.myLot && V.myLot.piece]); if (sig === now) return; now = sig;
      const row = (p, sub) => holdable(h('button.deco.info' + (p.state === 'smashed' ? '.gone' : ''), { type: 'button' }, art('piece', { ...p, size: 56 }), h('span', h('b', p.name), h('small', sub)), A.icon({ name: 'eye', size: 24 })), () => pieceNote(p.id), true);
      const part = (title, rows) => rows.length ? [h('h2', title), rows] : [];
      list.replaceChildren(...[part('Yours to sell', V.myLot ? [row(pc(V.myLot.piece), `Estimate ${pc(V.myLot.piece).estimate}. You go ${ORD[V.myLot.order]}.`)] : []),
        part('You own', V.owned.map((p) => row(p, p.kind === 'heirloom' ? `Heirloom. Estimate ${p.estimate}.` : p.unsold ? `Estimate ${p.estimate}. Nobody bid.` : `Estimate ${p.estimate}. You paid ${p.price}.`))),
        part('You sold', V.sold.map((p) => row(p, `${p.state === 'smashed' ? 'Smashed. ' : ''}Estimate ${p.estimate}. ${name(p.owner)} paid ${p.price}.`)))].flat(3));
    } };
  }
  const fresh = () => V.envelopes.received.filter((e) => e.id > seen).length;
  function postNote() {
    seen = Math.max(seen, ...V.envelopes.received.map((e) => e.id)); bar();
    const line = (e, s, dir) => h('div.mail', h('span', dir, who(s, 18), h('b', e.amount ? coins(e.amount) : 'empty')), h('q', e.note)), got = V.envelopes.received.slice(-4).reverse(), sent = V.envelopes.sent.filter((e) => e.round === V.round);
    return [h('h3', 'To you'), got.length ? got.map((e) => line(e, e.from, 'From ')) : h('p', 'Nobody has bribed you yet.'), sent.length ? [h('h3', 'From you, this round'), sent.map((e) => line(e, e.to, 'To '))] : null];
  }
  function envelopeSheet() {
    const el = h('section.page.post'), keep = () => (V.phase === 'insure' && !V.locked && (pick.ticks || []).length > 1 ? V.premium : 0), room = () => V.envelopes.room, max = () => Math.max(0, Math.min(V.coins - keep(), room())); let now = '', paint = () => {}, done = null;
    function build() {
      const { open, left, lastCall } = V.envelopes, finished = !open && lastCall && !['deal', 'bid', 'tie', 'sold', 'letter', 'draw'].includes(V.phase), read = hold('Hold to read your envelopes', postNote), top = (sub) => sheetTop('Envelopes', h('p', sub));
      paint = () => {};
      if (done) return el.replaceChildren(top(`${left} left this round`), h('div.body', art('envelope', { state: 'sealed', seat: you, color: me.color, size: 190 }), h('h2', `On its way to ${name(done.to)}`), h('p', `${done.amount ? cap(coins(done.amount)) : 'No coins'}, and “${done.note}”`), h('p.hint', 'The table will hear that an envelope moved, not whose.')), h('footer.foot', go('Done', () => { done = null; closeSheet(); })));
      if (!open || !left) return el.replaceChildren(top(open ? 'All three are gone this round.' : (finished && lastCall) || 'No envelopes just now.'), h('div.body', scene('envelope'), !finished && h('p', open ? (V.round < V.rounds ? 'You get three more next round.' : 'From now on, only charm is left.') : 'You can send them while somebody sells or answers questions, and while you insure, nominate or pull ropes.')), h('footer.foot', read));
      const seats = [1, 2, 3].map((k) => (you + k) % 4).map((s) => ({ s, b: h('button.deco.pick', { type: 'button', onclick: () => { draft.to = s; paint(); } }, who(s, 22)) }));
      const c = counter(() => draft.amount, (n) => { draft.amount = n; paint(); }, max, true, () => (max() < room() ? (max() ? `${max()} is all you can spend.` : 'Your purse is empty.') : room() ? `Your envelopes can hold only ${room()} more this round.` : `You have sent ${V.envelopes.limit} coins this round. Empty envelopes only.`)), asked = V.envelopes.notes.length > 6, notes = V.envelopes.notes.map((t, i) => ({ t, i })).filter((x) => !asked || (x.i !== 0 && x.i !== 2)).sort((a, b) => (b.i > 5) - (a.i > 5) || a.i - b.i).map(({ t, i }) => ({ i, b: h('button.deco.pick', { type: 'button', onclick: () => { draft.note = i; draft.say = t; paint(); } }, h('span', t)) }));
      const button = go('', async () => { if (draft.to == null || draft.note == null) return; const { to, amount, note: n } = draft; if (await send({ type: 'envelope', to, amount, note: n })) { done = { to, amount, note: V.envelopes.notes[n] }; draft = { to: null, amount: 0, note: null }; now = ''; if (sheet) sheet.update(); } });
      if (!notes.some((x) => x.i === draft.note) || V.envelopes.notes[draft.note] !== draft.say) draft.note = null; // the notes on offer change once two pieces hang
      paint = () => {
        draft.amount = Math.min(draft.amount, max()); c.paint();
        for (const x of seats) { x.b.classList.toggle('on', x.s === draft.to); x.b.setAttribute('aria-pressed', x.s === draft.to); }
        for (const x of notes) { x.b.classList.toggle('on', x.i === draft.note); x.b.setAttribute('aria-pressed', x.i === draft.note); }
        button.disabled = draft.to == null || draft.note == null;
        button.firstChild.textContent = draft.to == null ? 'Who is it for?' : draft.note == null ? 'Choose a note' : draft.amount ? `Send ${coins(draft.amount)} to ${name(draft.to)}` : `Send it empty to ${name(draft.to)}`;
      };
      el.replaceChildren(top(`${left} left this round, ${room() ? `${coins(room())} in all` : 'but no more coins'}.${lastCall ? ' None after the last ropes.' : ''}${keep() ? ` ${V.premium} coins are kept back for your insurance.` : ''}`), h('div.body.compose', h('h3', 'Who gets it?'), h('div.seats', { style: { gridTemplateColumns: seats.map((x) => `minmax(0,${Math.max(6, name(x.s).length)}fr)`).join(' ') } }, seats.map((x) => x.b)), h('h3', 'How many coins?'), c.el, h('h3', 'With which note?'), h('div.notes', notes.map((x) => x.b))), h('footer.foot', V.envelopes.received.length || V.envelopes.sent.length ? read : null, button));
      // a long name gets narrower letters rather than two lines
      requestAnimationFrame(() => { for (const { b } of seats) { const n = b.querySelector('.who span'), room = b.clientWidth - 48; if (n && room > 0 && n.offsetWidth > room) { n.style.width = room + 'px'; n.firstChild && n.replaceChildren(h('i', { style: { transform: `scaleX(${(room / n.scrollWidth).toFixed(3)})` } }, n.textContent)); } } });
      return paint();
    }
    return { el, update() { const sig = JSON.stringify([V.envelopes.open, V.envelopes.notes, V.envelopes.lastCall, V.envelopes.left, V.envelopes.received.length, done, keep()]); if (sig !== now) { now = sig; build(); } else paint(); } };
  }

  // ---------- the frame ----------
  const back = h('div.back', { 'aria-hidden': 'true' }, A.phoneBackground({ mood: 'deep', cls: 'bg-deep' }), A.phoneBackground({ mood: 'dim', cls: 'bg-dim' }));
  const late = h('p.late', { hidden: true }), main = h('main.main');
  const tab = (label, icon, more) => h('button.tab', { type: 'button', ...more }, A.icon({ name: icon, size: 28 }), h('span', label));
  const purseTab = holdable(tab('Hold: purse', 'purse'), purseNote), piecesTab = tab('Pieces', 'pieces', { onclick: () => openSheet('pieces') }), postTab = tab('Envelopes', 'envelope', { onclick: () => openSheet('envelopes') });
  const bottom = h('nav.bar', art('crest', { seat: you, color: me.color, shape: me.shape, size: 38 }), purseTab, piecesTab, postTab);
  function bar() {
    const n = fresh();
    piecesTab.classList.toggle('on', !!sheet && sheet.kind === 'pieces'); postTab.classList.toggle('on', !!sheet && sheet.kind === 'envelopes');
    postTab.classList.toggle('new', n > 0); postTab.classList.toggle('shut', !V.envelopes.open); postTab.lastChild.textContent = n ? `${n} new` : 'Envelopes';
  }
  root.append(back, h('div.frame', late, main, sheetBox, bottom));

  function render(view, info) {
    V = view; over = !!(info && info.over);
    const round = `${V.phase}|${V.round}|${V.lot}|${V.session ? V.session.index : ''}`; // choices belong to one moment and are forgotten after it
    if (round !== moment) { moment = round; pick = {}; armed = null; sentAt = 0;
      if (sheet && (V.yourMove || V.can.some((x) => x === 'donePitch' || x === 'rest'))) closeSheet(); } // never hide somebody's turn behind a sheet
    if (V.phase === 'ropes' || V.phase === 'question') before = { round: V.round, owned: V.owned.map((p) => ({ id: p.id, short: p.short, insured: p.insured })) };
    const mine = V.yourMove || V.can.some((x) => x !== 'envelope'), now = signature();
    if (now !== shown) {
      const first = !shown; shown = now; page = SCREENS[V.phase] ? SCREENS[V.phase]() : look('Look up', 'Something is happening at the table.', scene('lookup')); builtAt = first ? 0 : performance.now();
      if (holder && main.contains(holder)) closeNote();
      main.replaceChildren(page.el);
    }
    root.classList.toggle('acting', mine); root.classList.toggle('is-over', over || V.phase === 'results');
    root.classList.toggle('is-late', V.yourMove && V.patience > 0); late.hidden = !(V.yourMove && V.patience > 0); late.textContent = 'The candle is dying. Everybody is waiting for you.';
    if (page.update) page.update(); if (sheet && sheet.update) sheet.update(); bar();
    if (holder && !holder.isConnected) closeNote(); // a lifted finger can go unnoticed once its button is gone
  }
  return { render, destroy() { closeNote(); timers.forEach(clearTimeout); removeEventListener('pointerup', closeNote); removeEventListener('pointercancel', closeNote); removeEventListener('blur', closeNote); removeEventListener('pagehide', closeNote); document.removeEventListener('visibilitychange', hidden); } };
}
