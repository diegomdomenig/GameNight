// Somebody's Heavy: the private phone. One question at a time; everything secret lives in the header strip and the cards.
import * as A from './art.js';

const LOCKS = ['deal', 'reach', 'vote', 'throw'], TALKS = ['haggle', 'talk', 'argue'];
const lifts = (n) => (n === 1 ? '1 lift' : `${n} lifts`), coins = (n) => (n === 1 ? '1 coin' : `${n} coins`), times = (n) => (n === 1 ? 'one lie' : `${n} lies`);
const heaviest = (bag) => bag.slice().sort((a, b) => b.weight - a.weight || b.value - a.value)[0];

export function mount(root, api) {
  const { h, you, act } = api, nameOf = (s) => api.players[s].name;
  let view = null, cur = null, key = '', covered = false, chosen = null, note = null, timers = new Set();
  const later = (fn, ms) => { const t = setTimeout(() => { timers.delete(t); fn(); }, ms); timers.add(t); return t; };
  const send = (a) => act({ ...a, turn: view.turn });

  // ---------- small parts ----------
  const backing = (svg) => { svg.classList.add('backing'); return svg; };
  const num = (n, cls = '', color = A.PAL.ochre) => A.carvedNumber(n, { height: 60, color, cls: 'num ' + cls });
  const text = (el, t) => { if (el.textContent !== t) el.textContent = t; };
  const swap = (box, id, make) => { if (box.dataset.id === id) return; box.dataset.id = id; box.replaceChildren(...[make()].flat().filter(Boolean)); };
  const ask = (t) => h('h1.ask', t);
  function plankButton(label, onclick) {
    const say = h('span', label), under = h('small'), b = h('button.go', { type: 'button', onclick }, backing(A.plank(340, 72, { tone: '#B9742E', fit: 'none' })), backing(A.plank(340, 72, { tone: A.PAL.rock3, fit: 'none', cls: 'quiet' })), h('div', say, under));
    return { el: b, say: (t) => text(say, t), under: (t) => text(under, t), on: (yes) => { b.disabled = !yes; }, quiet: (yes) => b.classList.toggle('is-quiet', yes) };
  }
  const cardOf = (r, state) => A.relicCard(r.weight, r.floor, { value: r.value, state });
  const facts = (r) => [h('b', r.name), h('span.facts', 'weight', A.pips(r.weight, { size: r.weight * 13 }), A.coin(r.value, { size: 30 }), r.value === 1 ? 'coin' : 'coins')];
  const slot = (r, cls = '') => h('div.slot', { class: cls }, h('div.pic', A.relic(r.weight, r.floor, { size: 60 }), A.coin(r.value, { size: 28 })), A.pips(r.weight, { size: r.weight * 11 }), h('small', cls === 'gone' ? 'lost' : r.name.split(' ')[1]));

  // A row of cards where one can be picked. entries: [{id, draw(state), off, label}]
  function cardRow(entries, onPick) {
    let picked = null;
    const cells = entries.map((e) => {
      if (!e) return { el: h('div.pocket', { 'aria-hidden': 'true' }) };
      const el = h('button.card', { type: 'button', 'aria-pressed': 'false', disabled: e.off, onclick: () => { pick(e.id); onPick(e.id); } }, e.draw(e.off ? 'off' : 'normal'));
      return { el, e };
    });
    function pick(id) {
      if (id === picked) return;
      for (const { el, e } of cells) if (e && (e.id === picked || e.id === id)) { const on = e.id === id; el.replaceChildren(e.draw(on ? 'selected' : e.off ? 'off' : 'normal')); el.setAttribute('aria-pressed', on); }
      picked = id;
    }
    return { el: h('div.cards', cells.map((c) => c.el)), pick };
  }

  // Nine carved tiles, 0 to 8
  function tiles(onPick) {
    const all = Array.from({ length: 9 }, (_, n) => h('button.tile', { type: 'button', 'aria-pressed': 'false', 'aria-label': `Tell them ${n}`, onclick: () => onPick(n) }, num(n, '', A.PAL.bone)));
    return { el: h('div.tiles', all), set: (n) => all.forEach((b, i) => b.setAttribute('aria-pressed', i === n)) };
  }

  // Sends a secret choice. The button stays pressed until the Mac answers, and comes back if it refuses.
  function locker(label, make) {
    let busy = false, ready = false;
    const b = plankButton(label, async () => {
      if (busy || !ready) return;
      const m = make(); if (!m) return;
      busy = true; b.on(false); const at = view.turn;
      const r = await send(m.action);
      busy = false;
      if (r && r.error) b.on(ready); else { chosen = { at, ...m.show }; note = null; if (view && view.locked) draw(); }
    });
    b.on(false);
    return { el: b.el, say: b.say, on: (yes) => { ready = yes; if (!busy) b.on(yes); } };
  }

  // ---------- header: own secrets, always in the same place ----------
  const hd = (() => {
    const mini = h('div.mini'), strand = h('div.val'), said = h('div.val'), bag = h('div.val'), a = h('b'), b = h('span'), news = h('p.news');
    const secret = h('div.secrets', h('div', h('small', 'Strand'), strand), h('div', h('small', 'You said'), said), h('div', h('small', 'Bag'), bag)), trip = h('div.trip', a, b);
    mini.append(A.lantern(you, { size: 40, rays: false }));
    const hide = h('button.hide', { type: 'button', 'aria-label': 'Cover my secrets', onclick: () => cover(true) }, A.icon('hide', { size: 34 }), h('small', 'Hide'));
    const el = h('header.hd', h('div.top', mini, secret, trip, hide), news);
    return { el, update(v) {
      const open = ['deal', 'confession', 'scores', 'final'].includes(v.phase), m = v.you;
      el.hidden = v.phase === 'final'; secret.hidden = open; trip.hidden = !open; news.hidden = open;
      if (open) { text(a, v.times > 1 ? 'Last trip: coins x2' : `Expedition ${v.expedition} of ${v.expeditions}`); text(b, `Safe: ${coins(m.banked)}`); return; }
      swap(strand, 's' + m.strand, () => num(m.strand));
      swap(said, 'c' + m.claim, () => (m.claim == null ? h('i', '?') : num(m.claim, '', A.PAL.bone)));
      swap(bag, `b${m.bagWeight}/${m.bagValue}`, () => [A.icon('load', { size: 26 }), num(m.bagWeight, 'less', A.PAL.bone), A.coin(m.bagValue, { size: 32 })]);
      const hot = v.phase === 'hold' && v.step === 'fray';
      text(news, hot ? 'News of your strand, below' : note ? note : m.news ? (m.news.frayed ? `Your strand frayed: ${m.news.from} to ${m.news.to}.` : `Your strand did not fray. Still ${m.news.to}.`) : v.times > 1 ? `Last trip: coins x2. Safe: ${coins(m.banked)}.` : `Expedition ${v.expedition} of ${v.expeditions}. Safe: ${coins(m.banked)}.`);
    } };
  })();

  // ---------- screens: each returns {el, update(view)} and is kept while its question lasts ----------
  const screens = {
    deal(v) {
      let n = null;
      const go = locker('Pick a number', () => ({ action: { type: 'post', claim: n }, show: { claim: n } })), line = h('p.line', v.expedition === 1 ? 'Say it is weak and they may throw more away. Say it is strong and they may dare to go deeper.' : v.times > 1 ? 'The last trip. Whatever you bank this time counts twice.' : 'New rope, new strand. The whole rope holds between 12 and 28.');
      const t = tiles((x) => { n = x; t.set(n); go.say(`Tell them ${n}`); go.on(true); text(line, n === v.you.strand ? 'That is the truth. Nobody will believe it.' : `That is a lie: you hide ${Math.abs(n - v.you.strand)}. Keep a straight face.`.replace(/you hide/, n < v.you.strand ? 'you hide' : 'you add')); });
      return { el: h('section.deal', h('div.hero', h('div.cord', A.strand(you, { length: 420, strain: 0.45, fit: 'xMidYMid slice' })), h('div', h('p', 'Your strand really holds'), h('div.held', num(v.you.strand, 'huge'), h('small', 'A new strand holds 2 to 8.')))), ask('What will you tell them?'), line, t.el, go.el), update() {} };
    },

    // haggle, talk and argue share one page: the matter at hand, your bag, your public number, and one button to finish
    chat(v) {
      const phase = v.phase, words = phase === 'argue' ? 'arguing' : 'talking';
      const matter = h('div.matter', { class: phase }), pack = h('div.pack'), packLine = h('p.cap'), truth = h('p.truth');
      let wish = null;
      const t = tiles(async (n) => {
        if (n === view.you.claim && wish == null) return;
        wish = n; show(view);
        const r = await send({ type: 'claim', claim: n });
        if (wish === n) wish = null;
        if (cur === me) { if (r && r.error) show(view); else show({ ...view, you: { ...view.you, claim: n } }); }
      });
      const go = plankButton('Done ' + words, () => send({ type: 'ready', on: !view.ready }));
      function show(w) {
        const said = wish == null ? w.you.claim : wish, real = w.you.strand;
        t.set(said); text(truth, said === real ? `You told them ${said}. That is true.` : `You told them ${said}. It really holds ${real}.`);
        go.under(`${w.readyCount} of 4 done`); go.say(w.ready ? 'Wait, not done' : 'Done ' + words); go.quiet(w.ready);
        const bag = w.you.bag; swap(pack, 'p' + bag.map((r) => r.id), () => (bag.length ? [0, 1, 2, 3].map((i) => (bag[i] ? slot(bag[i]) : h('div.slot.none'))) : [A.bag({ who: you, state: 'empty', size: 84 }), h('p.hollow', 'Empty. For now.')]));
        const due = w.you.thanks + w.you.spoils; text(packLine, (bag.length ? 'In your bag, not safe yet' : 'Your bag') + (due ? `. Daylight adds ${coins(due)}.` : ''));
        if (phase === 'argue') swap(matter, [w.load, w.claimSum, w.lastHaul && w.lastHaul.clue].join(), () => [
          h('div', num(w.load), h('small', 'we weigh')), h('div', num(w.claimSum, '', A.PAL.bone), h('small', 'we say it holds')),
          w.lastHaul ? h('div', A.clue(w.lastHaul.clue, { size: 46 }), h('small', `held ${w.lastHaul.load}, ${w.lastHaul.clue}`)) : h('div', h('b.range', '12 to 28'), h('small', 'a fresh rope'))]);
      }
      if (phase === 'haggle') matter.append(...v.ask.relics.map((r) => slot(r)));
      if (phase === 'talk') matter.append(h('div', A.icon('deeper', { size: 40 }), h('p', h('b', 'Deeper'), `Relics pay ${v.ask.deeper.bonus} more. ${lifts(v.ask.deeper.hauls)} back up.`)), h('div', A.icon('up', { size: 40 }), h('p', h('b', 'Up'), `${lifts(v.ask.up.hauls)} to daylight. No more loot.`)));
      const q = phase === 'haggle' ? 'Agree who takes what' : phase === 'talk' ? 'Deeper or up? Talk.' : v.certain ? 'This lift cannot snap' : v.haulsLeft === 4 ? 'The bottom. Only up now.' : 'Who should throw?';
      const me = { el: h('section.chat', ask(q), matter, h('div.mine', packLine, pack), h('div.said', truth, t.el, h('p.cap', 'Tap to change. Everyone sees it.')), go.el), update: show };
      return me;
    },

    reach(v) {
      let id = null;
      const by = (x) => v.ask.relics.find((r) => r.id === x), info = h('div.info', h('b', 'Pick in secret'), h('span', 'If somebody else picks it too, it crumbles.'));
      const go = locker('Lock it in', () => ({ action: { type: 'reach', relic: id }, show: id === 'none' ? { kind: 'nothing', says: 'You reached for nothing' } : { relic: by(id), says: `You reached for the ${by(id).name}` } }));
      const row = cardRow([...v.ask.relics.map((r) => ({ id: r.id, draw: (s) => cardOf(r, s) })), { id: 'none', draw: (s) => A.choiceCard('nothing', { state: s }) }], (x) => { id = x; go.on(true); info.replaceChildren(...(x === 'none' ? [h('b', 'Nothing at all'), h('span', 'A saint. Or so you can say.')] : facts(by(x)))); });
      return { el: h('section.choose', ask('Which do you grab?'), row.el, info, go.el), update() {} };
    },

    vote(v) {
      let d = null; const { deeper, up } = v.ask;
      const go = locker('Lock it in', () => ({ action: { type: 'vote', deeper: d }, show: d ? { kind: 'deeper', says: 'You voted deeper' } : { kind: 'up', says: 'You voted up' } }));
      const row = cardRow([{ id: true, draw: (s) => A.choiceCard('deeper', { state: s }) }, { id: false, draw: (s) => A.choiceCard('up', { state: s }) }], (x) => { d = x; go.on(true); });
      return { el: h('section.choose.ballot', ask('Which way?'), row.el, h('div.two', h('p', `Floor ${deeper.floor}: each relic pays ${deeper.bonus} more.`, h('b', `${lifts(deeper.hauls)} back up`)), h('p', 'No more loot. Hold on tight.', h('b', `${lifts(up.hauls)} to daylight`))), h('p.line', 'Two for deeper, and down we go.'), go.el), update() {} };
    },

    throw(v) {
      const bag = v.you.bag, el = h('section.choose.throw'), dear = heaviest(bag); let id = null, target = null;
      const by = (x) => bag.find((r) => r.id === x);
      const calm = v.certain ? (v.haulsLeft > 1 ? 'Nobody needs to throw. But the next lift will be harder.' : 'Nobody needs to throw. Daylight is next.') : `We weigh ${v.load}, we say it holds ${v.claimSum}. A snap empties the heaviest bag.`;
      const start = !bag.length ? [h('b', 'Your bag is empty'), h('span', 'Lock in anyway, so nobody can tell.')] : [h('b', v.certain ? 'This lift cannot snap' : 'Nobody will know. Yet.'), h('span', calm)];
      const info = h('div.info', start);
      const go = locker('Lock it in', () => (target != null ? { action: { type: 'search', target }, show: { kind: 'search', says: `You search ${nameOf(target)}` } } : id === 'nothing' ? { action: { type: 'nothing' }, show: { kind: 'nothing', says: 'You throw nothing' } } : by(id) ? { action: { type: 'throw', relic: id }, show: { relic: by(id), says: `You throw the ${by(id).name}` } } : null));
      const row = cardRow([0, 1, 2, 3].map((i) => bag[i] && { id: bag[i].id, draw: (s) => cardOf(bag[i], s) }).concat({ id: 'nothing', draw: (s) => A.choiceCard('nothing', { state: s }) }, { id: 'search', off: !v.ask.canSearch, draw: (s) => A.choiceCard('search', { state: s }) }), (x) => {
        id = x; target = null; if (x === 'search') return whose();
        go.on(true); info.replaceChildren(...(x === 'nothing' ? [h('b', 'Throw nothing'), h('span', !bag.length ? 'Lock in anyway, so nobody can tell.' : v.certain ? calm : 'And hope that somebody else does.')] : [facts(by(x))[0], h('span', pays(by(x)))]));
      });
      const pays = (r) => `Worth ${coins(r.value)}. Thrown, it still pays ${r.weight} if you reach daylight.${v.times > 1 ? ' All x 2.' : ''}`;
      const why = v.you.searchUsed ? h('p.line', 'Your one Search is used up.') : null;
      function first() { id = target = null; row.pick(null); go.on(false); info.replaceChildren(...start); el.classList.replace('search', 'throw'); el.replaceChildren(ask('What do you throw?'), row.el, info, ...(why ? [why] : []), go.el); }
      function whose() {
        go.on(false);
        const people = v.ask.targets.map((s) => { const p = v.players[s]; return h('button.person', { type: 'button', 'aria-pressed': 'false', onclick: (e) => { target = s; people.forEach((b) => b.setAttribute('aria-pressed', b === e.currentTarget)); go.on(true); } },
          backing(A.plaque(s, 336, 84, { fit: 'none' })), h('div.face', A.hunter(s, { size: 64, mood: 'innocent' })), h('div', h('b', nameOf(s)), h('small', p.past ? `Before: threw ${p.past.threw}, told ${times(p.past.lies)}` : `Says the strand holds ${p.claim}`))); });
        el.classList.replace('throw', 'search');
        el.replaceChildren(h('div.askrow', ask('Your only Search: who is heaviest?'), h('button.back', { type: 'button', onclick: first }, 'Back')), h('div.people', people), h('p.line', 'All four bags count, yours too, after the throws. A tie is heaviest too.'), h('p.line.warn', 'Right: their heaviest relic goes, and pays you in daylight.', h('br'), `Wrong: your ${dear.name} goes.`), go.el);
      }
      first();
      return { el, update() {} };
    },

    // The same plain page for every choice. Your own choice is on a face-down card that you may turn over.
    locked(v) {
      const mineNow = chosen && chosen.at === v.turn ? chosen : null, deal = v.phase === 'deal';
      const front = h('div.front'), says = h('p.line', 'Tap the card to check your choice'), flip = h('button.flip', { type: 'button', 'aria-label': 'Check your choice' }, h('div.turn', h('div.rear', A.cardBack({ who: you })), front)); let shut;
      if (mineNow && !deal) front.append(mineNow.relic ? cardOf(mineNow.relic, 'normal') : A.choiceCard(mineNow.kind, {}));
      const close = () => { flip.classList.remove('open'); text(says, 'Tap the card to check your choice'); };
      flip.onclick = () => { clearTimeout(shut); if (flip.classList.contains('open')) return close(); flip.classList.add('open'); text(says, mineNow.says); shut = later(close, 3000); };
      return { el: h('section.locked', ask(deal ? `You told them ${v.you.claim}` : 'Locked in. Eyes on the table.'), h('div.stand', looker('innocent')), deal ? h('p.line.big', 'Said with a straight face. Waiting for the others.') : mineNow ? h('div.peek', flip, says) : h('p.line.big', 'Your choice is safe. Waiting for the others.')), update() {} };
    },

    // Everything that happens on the Mac. The plate below holds a private line once the room has seen it.
    watch() {
      const q = ask('Look at the table.'), stand = h('div.stand'), plate = h('div.plate'), inside = h('div.inside');
      plate.append(backing(A.plank(340, 170, { fit: 'none', tone: '#5E3826' })), inside);
      return { el: h('section.watch', q, stand, plate), update(v) {
        const r = v.result, scared = v.phase === 'snap';
        text(q, v.phase === 'haul' ? 'Hold your breath.' : scared && !r ? 'Oh dear. Look at the table.' : r && r.kind === 'news' ? 'Only you know this.' : 'Look at the table.');
        swap(stand, scared ? 'shock' : 'innocent', () => looker(scared ? 'shock' : 'innocent'));
        swap(inside, r ? v.turn + 'r' + v.step : v.phase, () => h('div.told', r ? told(v, r) : h('p.big', WATCH[v.phase] ? WATCH[v.phase](v) : 'Something is about to happen.')));
      } };
    },

    ledger(v) {
      const last = v.phase === 'scores', r = v.result, go = plankButton('', () => send({ type: 'ready', on: !view.ready })), page = ['strands', 'hands', 'throws'].indexOf(v.step);
      const done = last ? (v.expedition < v.expeditions ? 'Next expedition' : 'Who won?') : `Seen enough (${page + 1} of 3)`;
      const q = last ? (r.kind === 'snap' ? 'What is left' : 'Safe at last') : ['Who lied, and by how much?', 'Whose hand met yours?', 'Who threw nothing?'][page];
      const relics = r.kept.map((x) => slot(x)).concat(r.lost.map((x) => slot(x, 'gone')));
      return { el: h('section.ledger', ask(q), last ? null : h('p.line.big', ['All is revealed. Look at the table, then at the liar.', 'All is revealed. Look at the table, then at each other.', 'All is revealed. Look at the table and demand an apology.'][page]),
        h('div.sum', backing(A.stonePanel(336, 170, { fit: 'none', bolts: false })), h('div', h('small', 'This trip'), num(r.banked, 'big')), h('div', h('small', 'Safe in all'), num(r.total, 'big', A.PAL.bone))),
        relics.length ? h('div.pack', { class: relics.length > 4 ? 'many' : '' }, relics) : null, h('p.line', reason(r)), last && r.lies != null ? h('p.line', `You have told ${times(r.lies)}. An old number counts too. Lies only matter if coins are tied.`) : null, go.el),
      update(w) { go.under(`${w.readyCount} of 4 done`); go.say(w.ready ? 'Wait, not done' : done); go.quiet(w.ready); } };
    },

    final(v) {
      const r = v.result, place = ['', 'You won!', 'Second place', 'Third place', 'Last place'][r.place], art = { butterfingers: 'butter' };
      return { el: h('section.final', { class: r.awards.length ? '' : 'plain' }, ask(r.won && r.shared ? 'You share the win!' : place), h('div.podium', h('div.stand', looker(r.won ? 'smug' : 'innocent')), h('div', num(r.score, 'huge'), h('small', 'coins'))),
        h('div.trips', r.banks.map((b, i) => h('div', h('small', i === 2 ? 'Trip 3, x2' : `Trip ${i + 1}`), A.coin(b, { size: 46 }))), h('div', h('small', 'Lies'), num(r.lies, '', A.PAL.bone))),
        r.awards.length ? h('div.awards', r.awards.map((a) => h('div', A.award(art[a.key] || a.key, { size: 92 }), h('b', a.name), h('small', `${a.value} ${a.note}`)))) : h('p.line.big', 'No awards. Suspiciously well behaved.')), update() {} };
    },
  };
  const WATCH = {
    claims: () => 'Four numbers turn over. Watch their faces, not yours.', descend: (v) => `Down to floor ${v.floor}. Going down is always safe.`, grab: () => 'Hands in the dark. Did they keep the deal?', voteReveal: () => 'The votes are being counted.',
    throwReveal: () => 'Listen for the thud.', search: () => 'Somebody has to open a bag.', haul: () => 'Nobody breathe.', hold: () => 'Still in one piece.', snap: () => 'Hold on to something. Anything.', surface: () => 'Daylight. Act innocent.',
  };
  const lookers = {};
  function looker(mood) { return (lookers[mood] = lookers[mood] || h('div.me', A.glow({ size: 300, color: A.LANTERNS[A.lanternOf(you)].dark }), A.hunter(you, { size: 200, mood }))); }

  // Why the bag came home as it did
  function reason(r) {
    const twice = r.times > 1 && r.banked;
    if (r.kind === 'surface' && (r.thanks || r.spoils)) return [`Bag ${r.kept.reduce((n, x) => n + x.value, 0)}`, r.thanks && `throws ${r.thanks}`, r.spoils && `Search ${r.spoils}`].filter(Boolean).join(' + ') + (twice ? ', all x 2.' : '.');
    if (r.kind === 'surface') return (r.kept.length ? 'Everything in your bag came home.' : 'Your bag was empty. Nothing to show for it.') + (twice ? ' It counts twice.' : '');
    if (!r.lost.length) return 'An empty bag. And without daylight, a throw pays nothing.';
    if (r.heaviest === true || (!r.kept.length && r.lost.length > 1)) return 'Yours was the heaviest bag. It all went.';
    if (r.kept.length) return `Not the heaviest. You lost your best ${r.lost.length === 1 ? 'one' : r.lost.length} and kept ${r.kept.length}${twice ? ', x 2' : ''}.`;
    return r.heaviest === false ? 'Not the heaviest, but half of one relic is still one relic.' : 'You had one relic. Heaviest or not, half of one is still one.';
  }
  function told(v, r) {
    const line = (pic, ...t) => [h('div.pic', pic), h('p.big', ...t)];
    switch (r.kind) {
      case 'got': return line(A.relic(r.relic.weight, r.relic.floor, { size: 96 }), r.text);
      case 'crumbled': return line(A.relic(r.relic.weight, r.relic.floor, { size: 96, state: 'cracked' }), `Somebody else grabbed the ${r.relic.name} too. It crumbled.`);
      case 'nothing': return line(A.icon('nothing', { size: 90 }), r.text);
      case 'paid': return line(r.relic ? A.relic(r.relic.weight, r.relic.floor, { size: 96 }) : A.icon('nothing', { size: 90 }), r.text);
      case 'right': return line(r.coins ? A.coin(r.coins, { size: 90 }) : A.icon('search', { size: 90 }), r.text);
      case 'news': return [h('div.pic.fray', num(r.to, 'big')), h('p.big', r.text)];
      default: return [h('div.pic.fray', num(r.banked, 'big'), h('small', 'safe')), h('p.big', reason(r))];
    }
  }

  // ---------- frame ----------
  const body = h('div.bd'), lid = h('button.lid', { type: 'button', hidden: true, onclick: () => cover(false) }, h('div.in', A.lantern(you, { size: 120, state: 'dim' }), h('b', 'Covered'), h('span', 'Tap to look again'), h('span.call')));
  function cover(yes) { covered = yes; lid.hidden = !yes; hd.el.inert = body.inert = yes; if (view) text(lid.querySelector('.call'), yes && view.yourMove ? 'You are needed.' : ''); }
  root.append(h('div.wall', A.phoneBackdrop(you, { height: 844 })), hd.el, body, lid);

  function draw() {
    const v = view, p = v.phase;
    const kind = v.locked && LOCKS.includes(p) ? 'locked' : LOCKS.includes(p) ? p : TALKS.includes(p) ? 'chat' : p === 'confession' || p === 'scores' ? 'ledger' : p === 'final' ? 'final' : 'watch';
    const k = kind === 'watch' ? kind : kind + v.turn + '/' + v.expedition + (kind === 'locked' && chosen && chosen.at === v.turn ? '+' : '');
    if (k !== key) { key = k; cur = screens[kind](v); cur.el.classList.add('scr'); body.replaceChildren(cur.el); if (root.parentElement) root.parentElement.scrollTop = 0; }
    cur.update(v);
  }
  return {
    render(v) {
      // A private line stays in the header until the next choice is locked, for anybody who was looking up at the time
      if (v.result && ['got', 'crumbled', 'nothing', 'paid', 'right'].includes(v.result.kind)) note = v.result.kind === 'nothing' ? `Floor ${v.floor}: you took nothing.` : v.result.kind === 'right' ? (v.result.coins ? `Right! Daylight will add ${coins(v.result.coins)}.` : 'Right! But the bag was empty.') : v.result.text;
      if (v.phase === 'deal' || v.phase === 'descend' || v.phase === 'hold') note = null;
      view = v; hd.update(v); draw(); cover(covered);
    },
    destroy() { timers.forEach(clearTimeout); timers.clear(); },
  };
}
