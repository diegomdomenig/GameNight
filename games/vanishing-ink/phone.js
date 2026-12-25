// Vanishing Ink: the private phone. Nothing secret is ever in the page unless a finger is holding a button.
import * as A from './art.js';

const GOODS = A.GOOD_IDS, WHATS = [...GOODS, 'coins'];
const PEEK_MS = 300, SIGN_MS = 950;
const count = (list, x) => list.filter((y) => y === x).length;
const amount = (t, w) => (w === 'coins' ? t.coins : count(t.cards, w));
const plural = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`;
const and = (list) => (list.length < 2 ? list.join('') : list.slice(0, -1).join(', ') + ' and ' + list[list.length - 1]);
const what = (w) => (w === 'coins' ? 'coins' : A.GOODS[w].name.toLowerCase());
const nth = (n) => ['', '1st', '2nd', '3rd', '4th'][n];

export function mount(root, api) {
  const { h, players, you, token } = api;
  const name = (seat) => players[seat].name;
  const who = (seat, size = 22) => h('span.who', token(players[seat], size), h('span', name(seat)));

  A.installMotion(root);
  const box = h('div.box'), secretsEl = h('div.secrets', { 'aria-live': 'off' }), over = h('div.over');
  const teaEl = h('div.teatime', h('div.scene', A.waitScene('tea')), h('header.ask', h('h2', 'The market is having tea.')));
  const frame = h('div.frame', h('div.desk', A.phoneDesk()), h('div.night'), box, teaEl, secretsEl, over);
  root.append(frame);

  let V = null, info = {}, screen = null, screenKey = '';
  let open = null, mode = 'view'; // which deal is open, and what is being done with it: view | build | ink
  let drafts = {}, draftRound = 0, crossed = {}, seenRev = {}, busy = null, wasDone = false, askedDone = null;
  let queue = Promise.resolve();
  const act = (action) => { const p = queue.then(() => api.act(action)); queue = p.catch(() => {}); return p; };

  // ---------- press and hold ----------
  // Shows on press; hides on release, on leaving the button, on a cancelled touch and when the page is hidden.
  const held = new Map();
  function hold(btn, show, hide) {
    let id = null;
    const start = (key) => { if (id != null) return; id = key; btn.classList.add('held'); held.set(stop, btn); show(); };
    const stop = () => { if (id == null) return; id = null; btn.classList.remove('held'); held.delete(stop); hide(); };
    btn.classList.add('hold');
    btn.addEventListener('pointerdown', (e) => { if (e.button) return; try { btn.setPointerCapture(e.pointerId); } catch {} start(e.pointerId); });
    btn.addEventListener('pointermove', (e) => { if (e.pointerId !== id) return; const r = btn.getBoundingClientRect(); if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) stop(); });
    for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) btn.addEventListener(n, (e) => { if (e.pointerId === id) stop(); });
    btn.addEventListener('keydown', (e) => { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); start('key'); } });
    btn.addEventListener('keyup', () => { if (id === 'key') stop(); });
    btn.addEventListener('blur', stop);
    btn.addEventListener('contextmenu', (e) => e.preventDefault());
    btn.addEventListener('touchstart', (e) => { if (e.cancelable) e.preventDefault(); }, { passive: false });
    return btn;
  }
  const dropHolds = () => [...held.keys()].forEach((stop) => stop());
  const dropLost = () => [...held].forEach(([stop, btn]) => { if (!btn.isConnected) stop(); });
  const onHide = () => { if (document.hidden) dropHolds(); };
  document.addEventListener('visibilitychange', onHide); addEventListener('pagehide', dropHolds); addEventListener('blur', dropHolds);

  // A render must never swap a button under a finger that is tapping it
  let fingerAt = 0, late = 0;
  const down = () => { fingerAt = performance.now(); }, up = () => { fingerAt = 0; if (late) { clearTimeout(late); late = setTimeout(() => { late = 0; draw(); }, 30); } };
  root.addEventListener('pointerdown', down, true); addEventListener('pointerup', up, true); addEventListener('pointercancel', up, true);

  // ---------- pieces ----------
  const paper = (cls, seed, tone, ...kids) => { const bg = A.parchment(340, 200, { seed, tone: tone || undefined }); bg.setAttribute('preserveAspectRatio', 'none'); return h('div.paper.' + cls, bg, h('div.ink', kids)); };
  const button = (cls, icon, label, onclick, props) => h('button.' + cls, { onclick, ...props }, icon && A.icon(icon, { size: 30, color: cls.startsWith('go') ? A.PALETTE.brassLit : A.PALETTE.brick, color2: cls.startsWith('go') ? '#FFF9E8' : '#FBE3B4' }), h('span', label));
  const ask = (text, sub) => h('header.ask', h('h2', text), sub && h('p', sub));
  const icons = (t, size) => h('span.icons', t.cards.map((g) => A.goodIcon(g, { size, title: A.GOODS[g].name })), t.coins > 0 && A.coin({ size: size * 0.92, label: t.coins, title: plural(t.coins, 'coin') }));
  // Which cards in a row carry the public "promised" clip: as many of each good as are promised, first ones first
  const promisedAt = (p) => { const left = {}; return p.cards.map((g) => { left[g] = left[g] == null ? count(p.promised, g) : left[g]; return left[g]-- > 0; }); };

  // ---------- secrets ----------
  function secretsBody() {
    const s = V.secrets, rows = [];
    rows.push(h('div.sec', h('b', 'Vanishing ink left'), h('div.vials', h('span.big', String(s.vials)), s.vials ? A.vialRow(Math.min(s.vials, 6), { size: 104 }) : h('p', 'Only real ink from now on.')), s.vials > 0 && h('p', s.vials > s.spare ? `${s.vials - s.spare} of them ${s.vials - s.spare > 1 ? 'are' : 'is'} in an open offer. Unused, each is worth 1 coin at the end.` : 'Unused, each is worth 1 coin at the end.')));
    if (s.inks.length) rows.push(h('div.sec', h('b', 'What you really signed'), s.inks.map((x) => { const d = V.deals.find((y) => y.place === x.place);
      return h('div.inkline', who(x.with, 18), h('i', x.ink === 'real' ? 'REAL' : 'VANISHING'), d && d.give && icons(d.give, 26), x.status === 'offered' && h('small', 'not agreed yet')); }), h('p', 'Real ink must deliver.')));
    return paper('secretsheet', 41, null, h('div.top', A.patronCard(s.patron.good, { class: 'patroncard' }), h('div.sec.earned', h('b', 'Patron coins so far'), h('div', A.coin({ size: 62, label: s.patronCoins })), h('p', `${s.patronCards} ${what(s.patron.good)} sold. Each one pays 2 at the very end.`))), rows);
  }
  let showing = null; // 'bar' or 'head' while the secrets button is held
  function drawSecrets() { secretsEl.className = 'secrets' + (showing ? ' on from-' + showing : ''); secretsEl.replaceChildren(...(showing ? [secretsBody()] : [])); }
  function secretsButton(from) {
    const pic = (n) => A.icon(n, { size: 30, color: A.PALETTE.brick, color2: '#FFF6DC' }), face = h('span.face', pic('hidden')), text = from === 'bar' ? h('span', 'Hold: my secrets') : null;
    return hold(h('button.eye.in-' + from, { 'aria-label': 'Hold for my secrets' }, face, text), () => { face.replaceChildren(pic('secrets')); showing = from; drawSecrets(); }, () => { face.replaceChildren(pic('hidden')); showing = null; drawSecrets(); });
  }
  // The drawer at the bottom. It lives outside the screens, so that a new screen does not take the button from under a thumb.
  const lever = h('button.lever', { role: 'switch', onclick: () => { const on = !V.done; askedDone = on; act({ type: 'setDone', on, phase: V.phase }).then((r) => { if (r && r.error) { askedDone = null; paintBar(V.done); } }); paintBar(on); } }, h('span.slot', h('span.knob')), h('span.words'));
  const bar = h('div.drawer', secretsButton('bar'), lever); frame.insertBefore(bar, secretsEl);
  function paintBar(on) {
    lever.classList.toggle('on', on); lever.setAttribute('aria-checked', on);
    lever.lastChild.textContent = on ? 'Done dealing' : 'No more deals';
  }

  // ---------- ink ----------
  const inkTrouble = (ink, give, place) => {
    const s = V.secrets, away = s.inks.filter((x) => x.status === 'offered' && x.ink === 'vanishing' && x.place !== place);
    if (ink === 'vanishing') return s.vials > away.length ? null : `Vanishing will not work: ${s.vials ? `what you have left is in your offer to ${and(away.map((x) => name(x.with)))}` : 'you have none left'}.`;
    const bad = WHATS.filter((w) => amount(give, w) > s.free[w]); if (!bad.length) return null;
    return `Real will not work: ${bad.map((w) => { const l = s.locked.find((x) => x.what === w); return `${what(w)} ${w === 'coins' ? 'are' : 'is'} promised to ${l ? and(l.with.map(name)) : 'somebody'}`; }).join(', ')}.`;
  };
  // Two identical bottles in random places. give(): my side of the deal, or null while a side is still empty.
  function inkPanel(place, give, sign) {
    const order = Math.random() < 0.5 ? ['real', 'vanishing'] : ['vanishing', 'real'];
    let peeked = false, timer = 0, again = false, heldNow = false;
    const msg = h('p.msg', { 'aria-live': 'polite' }), tags = order.map(() => h('span.label'));
    const say = () => {
      const g = give(), ready = g && peeked; el.classList.toggle('ready', !!ready);
      msg.textContent = heldNow ? held2(g) : !g ? 'Each side must give something.' : again ? 'That bottle will not work. Peek again.' : peeked ? 'Now tap a bottle to sign.' : 'Pick your ink. Hold the eye to see which is which.';
    };
    const held2 = (g) => { const t = { cards: [], coins: 0 }, bad = order.map((k) => inkTrouble(k, g || t, place)).filter(Boolean), n = V.secrets.vials; return bad.length > 1 ? 'Neither ink will work. Change what you give.' : bad[0] || `Real must deliver. Vanishing gives nothing and uses 1 of your ${n}.`; };
    const bottles = order.map((ink, i) => h('button.bottle', { 'aria-label': i ? 'Right bottle' : 'Left bottle', onclick: () => {
      const g = give(); if (!g) return nudge('Each side must give something.'); if (!peeked) return nudge('Hold the eye first.');
      if (inkTrouble(ink, g, place)) { again = true; say(); return nudge(); }
      if (!busy) sign(ink);
    } }, A.inkBottle(), tags[i]));
    const nudge = (t) => { if (t) msg.textContent = t; msg.classList.remove('nudge'); void msg.offsetWidth; msg.classList.add('nudge'); };
    const peek = hold(h('button.peek', A.icon('secrets', { size: 40, color: A.PALETTE.brassLit }), h('span', 'Hold to peek')),
      () => { heldNow = true; again = false; order.forEach((k, i) => { tags[i].textContent = k === 'real' ? 'REAL' : 'VANISHING'; }); timer = setTimeout(() => { peeked = true; }, PEEK_MS); say(); },
      () => { heldNow = false; clearTimeout(timer); tags.forEach((t) => { t.textContent = ''; }); say(); if (!peeked && give()) nudge('Keep your finger on the eye a little longer.'); });
    const el = h('div.inkpanel', msg, h('div.bottles', bottles[0], peek, bottles[1]));
    say();
    return { el, say };
  }
  // The same quill, the same words and the same time for both inks
  async function sign(action, done) {
    if (busy) return;
    dropHolds(); const place = action.place, before = action.rev; busy = { place };
    over.replaceChildren(h('div.signing', paper('note', 23, null, A.signatureArt(name(you), { width: 250, height: 96, hand: you, state: 'write' })), A.quill({ size: 110 })));
    over.classList.add('on');
    const wait = new Promise((ok) => setTimeout(ok, SIGN_MS)), r = await act(action);
    await wait;
    const now = () => V.deals.find((d) => d.place === place);
    if (!(r && r.error) && action.type !== 'changeInk') for (let i = 0; i < 20 && now() && now().rev === before; i++) await new Promise((ok) => setTimeout(ok, 60));
    busy = null; over.classList.remove('on'); over.replaceChildren(); done(!(r && r.error), now()); screenKey = ''; draw();
  }

  // ---------- drafts ----------
  const STORE = 'gn-vanishing-ink-' + you;
  const save = () => { try { sessionStorage.setItem(STORE, JSON.stringify({ round: draftRound, drafts })); } catch {} };
  const load = () => { try { const s = JSON.parse(sessionStorage.getItem(STORE)); if (s && s.round === V.round) for (const [k, d] of Object.entries(s.drafts)) { const deal = V.deals.find((x) => x.place === Number(k)); if (deal && deal.rev === d.rev && deal.status !== 'signed') drafts[k] = d; } } catch {} };
  const picksFor = (cards, goods) => { const used = []; for (const g of goods) for (let i = cards.length - 1; i >= 0; i--) if (cards[i] === g && !used.includes(i)) { used.push(i); break; } return used; };
  const terms = (side, cards) => ({ cards: side.sel.map((i) => cards[i]).filter(Boolean).sort((a, b) => GOODS.indexOf(a) - GOODS.indexOf(b)), coins: side.coins });
  const some = (t) => t.cards.length > 0 || t.coins > 0;
  function draftFrom(d, t) {
    const side = (x, seat) => ({ sel: x ? picksFor(V.players[seat].cards, x.cards) : [], coins: x ? x.coins : 0 });
    drafts[d.place] = { rev: d.rev, give: side(t && t.give, you), get: side(t && t.get, d.with) }; save(); return drafts[d.place];
  }
  const started = (d) => d && (d.give.sel.length || d.get.sel.length || d.give.coins || d.get.coins);

  // ---------- one deal ----------
  const go = (place, m = 'view') => { open = place; mode = m; screenKey = ''; dropHolds(); draw(); box.scrollTop = 0; };
  const head = (d, text) => h('div.head', h('button.back', { 'aria-label': 'Back to all deals', onclick: () => { const now = V.deals.find((x) => x.place === d.place); go(mode === 'ink' || (mode === 'build' && now && now.status === 'offered') ? d.place : null); } }, A.icon('back', { size: 32, color: A.PALETTE.brassLit })), h('h2', text, who(d.with, 24)), secretsButton('head'));

  function builder(d0) {
    const them = d0.with, place = d0.place;
    let draft = drafts[place] || draftFrom(d0, d0.status === 'offered' ? d0 : d0.mine.returned), tagKey = '';
    const deal = () => V.deals.find((x) => x.place === place), strip = h('div.strip');
    const sideTerms = (k) => terms(draft[k], V.players[k === 'give' ? you : them].cards);
    const ink = inkPanel(place, () => { const g = sideTerms('give'); return some(g) && some(sideTerms('get')) ? g : null; }, (k) => {
      const d = deal(); if (!d) return;
      if (d.status === 'offered' && d.from === them && draft.rev !== d.rev) { crossed[place] = true; api.toast(`${name(them)}'s offer got here first.`); return go(place); }
      sign({ type: 'offer', place, rev: draft.rev, give: sideTerms('give'), get: sideTerms('get'), ink: k }, (ok, now) => {
        if (ok) { delete drafts[place]; delete crossed[place]; save(); mode = 'view'; api.toast('Signed and sent.'); } else if (now && now.status === 'offered' && now.from === them) { crossed[place] = true; mode = 'view'; }
      });
    });
    const side = (k, seat, label) => {
      const cards = h('div.cards'), num = h('span.num'), me = seat === you;
      const step = (by) => { const s = draft[k], most = Math.min(V.limits.coins, V.players[seat].coins), n = s.coins + by; if (n < 0) return; if (n > most) return api.toast(most < V.limits.coins ? `${me ? 'You have' : name(seat) + ' has'} only ${plural(most, 'coin')} on the table.` : `${plural(most, 'coin')} at most.`); s.coins = n; paint(); };
      const coin = (icon, label2, by) => h('button.step', { 'aria-label': label2, onclick: () => step(by) }, A.icon(icon, { size: 28, color: A.INK }));
      const build = () => {
        const p = V.players[seat], prom = promisedAt(p);
        cards.replaceChildren(...p.cards.map((g, i) => h('button.card', { 'data-i': i, 'aria-label': `${A.GOODS[g].name}${prom[i] ? ', already promised' : ''}`, onclick: (e) => {
          const s = draft[k].sel, at = s.indexOf(i);
          if (at >= 0) s.splice(at, 1); else if (V.limits.cards === 1) s.splice(0, s.length, i); else if (s.length >= V.limits.cards) { const b = e.currentTarget; b.classList.remove('no'); void b.offsetWidth; b.classList.add('no'); return api.toast(`${V.limits.cards} cards at most on each side.`); } else s.push(i);
          paint();
        } }, A.goodCard(g), prom[i] && h('span.prom', 'promised'))));
      };
      const paint1 = () => { [...cards.children].forEach((c, i) => { const on = draft[k].sel.includes(i); c.classList.toggle('on', on); c.setAttribute('aria-pressed', on); }); num.replaceChildren(A.coin({ size: 44, label: draft[k].coins })); num.classList.toggle('none', !draft[k].coins); };
      return { el: h('section.side', h('div.row', h('h3', label), V.limits.coins > 0 ? h('div.coins', coin('minus', 'One coin less', -1), num, coin('plus', 'One coin more', 1)) : h('b.single', 'one card')), cards), build, paint: paint1 };
    };
    const a = side('give', you, 'You give'), b = side('get', them, `${name(them)} gives`);
    const paint = () => { a.paint(); b.paint(); ink.say(); save(); };
    function update() {
      const d = deal(); if (!d) return;
      const key = JSON.stringify([V.players[you].promised, V.players[them].promised]);
      if (key !== tagKey) { tagKey = key; a.build(); b.build(); }
      let note = null;
      if (d.status === 'offered' && d.from === them && draft.rev !== d.rev) note = h('button.news', { onclick: () => { crossed[place] = true; go(place); } }, `${name(them)} has sent you an offer.`, h('b', 'Look at it'));
      else {
        if (draft.rev !== d.rev) draft.rev = d.rev; // empty again, or my own offer that got through
        const l = d.last, r = d.mine.returned;
        if (d.status === 'empty' && r) note = h('p', r.why ? `You promised ${and(r.why.what.map(what))} to ${name(r.why.with)}, so this offer came back. Send it again, if you dare.` : 'You took it back.');
        else if (d.status === 'empty' && l && l.by === them) note = h('p', l.kind === 'refuse' ? `${name(them)} said no. Try something else.` : l.kind === 'takeBack' ? `${name(them)}'s offer is off the table. Ask why.` : l.kind === 'back' ? `${name(them)} promised the same to somebody else, so the offer went back.` : '');
        else if (d.status === 'offered') note = h('p', 'The old offer stands until you send this one.');
      }
      const nk = JSON.stringify([d.status, d.rev, d.from, d.last]);
      if (strip.dataset.k !== nk) { strip.dataset.k = nk; strip.replaceChildren(...(note ? [note] : [])); strip.hidden = !note; }
      paint();
    }
    update();
    return { el: h('div.screen.build', head(d0, 'Deal with'), strip, a.el, b.el, ink.el), update };
  }

  const column = (label, t, twice) => h('div.col', h('h3', label), h('div.goods' + (t.cards.length === 1 ? '.one' : ''), t.cards.map((g) => A.goodCard(g, { state: twice && twice.includes(g) ? 'twice' : 'normal' }))), t.coins > 0 && h('div.gold', A.coin({ size: 50, label: t.coins }), h('span', t.coins === 1 ? 'coin' : 'coins')));
  const sheet = (d, tone) => paper('terms', d.place * 7, tone, column('You give', d.give), h('div.swap', A.icon('next', { size: 30, color: A.PALETTE.brick, color2: '#FBE3B4' }), A.icon('next', { size: 30, color: A.PALETTE.brick, color2: '#FBE3B4', class: 'flip' })), column(`${name(d.with)} gives`, d.get));
  // What everybody knows about this person's honesty
  function gossip(seat) {
    const p = V.players[seat], all = p.record.real + p.record.vanishing;
    return h('p.gossip', p.vials ? `${name(seat)} began this round with ${p.vials} vanishing ink.` : `${name(seat)} has no vanishing ink. This must be real.`, all > 0 && ` So far: ${p.record.real} real, ${p.record.vanishing} fake.`);
  }
  function received(d) {
    const changed = seenRev[d.place] != null && seenRev[d.place] !== d.rev && d.last.kind !== 'offer', them = name(d.with); seenRev[d.place] = d.rev;
    const title = changed ? `${them} changed the deal. Look again.` : crossed[d.place] ? `${them}'s offer got here first.` : d.last.kind === 'counter' ? `${them} wants this instead.` : `${them} offers you this.`;
    let foot;
    if (mode === 'ink') foot = inkPanel(d.place, () => d.give, (ink) => sign({ type: 'agree', place: d.place, rev: d.rev, ink }, (ok, now) => { mode = 'view'; if (ok && now && now.status === 'signed') api.toast('Signed.'); })).el;
    else foot = h('div.answers', button('go', 'agree', 'Agree', () => go(d.place, 'ink')),
      h('div.two', button('alt', 'refuse', 'No thanks', () => { act({ type: 'refuse', place: d.place, rev: d.rev }); delete drafts[d.place]; api.toast(`You said no to ${them}.`); go(null); }),
        started(drafts[d.place]) ? button('alt', 'change', 'Send mine instead', () => { drafts[d.place].rev = d.rev; delete crossed[d.place]; go(d.place, 'build'); }) : button('alt', 'change', 'Change it', () => { draftFrom(d, d); go(d.place, 'build'); })));
    return { el: h('div.screen.deal', head(d, 'Deal with'), h('p.title', title), sheet(d), mode !== 'ink' && gossip(d.with), foot) };
  }
  function sent(d) {
    const them = name(d.with);
    const foot = mode === 'ink' ? inkPanel(d.place, () => d.give, (ink) => sign({ type: 'changeInk', place: d.place, rev: d.rev, ink }, (ok) => { mode = 'view'; if (ok) api.toast('Signed again. Nobody was told.'); })).el
      : h('div.answers', h('div.two', button('alt', 'ink', 'Pick ink again', () => go(d.place, 'ink')), button('alt', 'change', 'Change it', () => { draftFrom(d, d); go(d.place, 'build'); })),
        button('alt', 'back', 'Take it back', () => { act({ type: 'takeBack', place: d.place, rev: d.rev }); api.toast('You took it back.'); go(null); }));
    return { el: h('div.screen.deal', head(d, 'Deal with'), h('p.title', `Waiting for ${them}. Look up and be convincing.`), sheet(d, '#DED3BC'), foot) };
  }
  function signedDeal(d) {
    const side = (seat, t, twice) => ({ player: players[seat], cards: t.cards, coins: t.coins, sig: 'ink', twice }), them = name(d.with);
    return { el: h('div.screen.deal.final', head(d, 'Deal with'), h('p.title', 'Signed. No going back.'), h('div.big', A.contract({ state: 'signed', place: d.place, left: side(you, d.give, d.giveTwice), right: side(d.with, d.get, d.getTwice) })),
      d.getTwice.length ? h('p.alarm', `${them} has promised the same ${and(d.getTwice.map(what))} twice. Ask about that.`) : d.giveTwice.length ? h('p.alarm', `Everybody can see you promised the same ${and(d.giveTwice.map(what))} twice.`) : h('p.quiet', !d.give.cards.length || !d.get.cards.length ? 'No honest bonus here: both sides must give goods.' : d.give.cards.some((g) => d.get.cards.includes(g)) ? 'No honest bonus here: the goods must be different.' : `If both of you used real ink, you each earn ${plural(V.pays.honest, 'coin')} extra.`),
      button('go', null, 'Back to my deals', () => go(null))) };
  }

  // ---------- all three deals ----------
  const twiceTag = (list) => `${list.map(what).join(', ')} twice!`; // which promise was made twice
  function tile(d) {
    const p = V.players[d.with], last = V.phase === 'last', shut = d.tile === 'closed' || (last && !d.live && d.status !== 'signed'), l = d.last;
    const state = shut ? 'closed' : d.tile;
    let text = { answer: 'Wants your answer', waiting: 'Waiting for an answer', signed: 'Signed', closed: 'Closed', write: 'Write a deal' }[state];
    if (state === 'write' && started(drafts[d.place])) text = 'Finish your deal';
    else if (state === 'write' && l && l.kind === 'back') text = l.by === you ? 'Your offer came back' : 'Offer is off the table';
    else if (state === 'write' && l && l.kind === 'takeBack') text = 'Offer is off the table';
    else if (state === 'write' && l && l.kind === 'refuse' && l.by === d.with) text = 'Said no. Try again?';
    const body = d.give && !shut ? h('span.mini', h('span.lbl', 'give'), icons(d.give, 26), h('span.lbl', 'get'), icons(d.get, 26)) : shut ? null : h('span.mini', h('span.lbl', 'has'), icons({ cards: p.cards, coins: 0 }, 26));
    const inner = [h('span.pic', A.dealPicture(state)), h('span.txt', h('span.nm', who(d.with, 20)), h('span.st', text, state === 'signed' && d.getTwice.length > 0 && h('b.red', twiceTag(d.getTwice))), body)];
    const bg = A.parchment(340, 104, { seed: d.place * 5, tone: state === 'waiting' ? '#DED3BC' : state === 'closed' ? '#A8926A' : undefined }); bg.setAttribute('preserveAspectRatio', 'none');
    return h('button.tile.t-' + state, { disabled: shut, onclick: () => go(d.place) }, bg, inner);
  }
  function handStrip() {
    const p = V.players[you], prom = promisedAt(p);
    return h('div.hand', h('div.fan', p.cards.map((g, i) => h('span', { style: { '--i': i - (p.cards.length - 1) / 2 } }, A.goodCard(g, { state: p.twice.includes(g) ? 'twice' : prom[i] ? 'promised' : 'normal' })))), h('div.dish', A.coinPile(p.coins), h('b', String(p.coins))));
  }
  function homeAsk() {
    const answers = V.deals.filter((d) => d.tile === 'answer'), openDeals = V.deals.filter((d) => d.status === 'empty' || d.status === 'offered');
    if (V.phase === 'last') {
      if (answers.length) return ['Yes or no? Last chance.', answers.length > 1 ? `${and(answers.map((d) => name(d.with)))} want an answer.` : `${name(answers[0].with)} wants an answer.`];
      const mine = V.deals.filter((d) => d.live && d.status === 'offered');
      if (mine.length) return ['Last chance to sign', `${and(mine.map((d) => name(d.with)))} must answer. Look up and stare.`];
      return V.deals.some((d) => d.live) ? ['Last chance to sign', 'There is still time for one more offer.'] : ['Your deals are finished.', 'Look up and watch them sweat.'];
    }
    if (answers.length) return [answers.length > 1 ? `${answers.length === 2 ? 'Two' : 'Three'} people want an answer.` : `${name(answers[0].with)} wants an answer.`, tip()];
    if (!openDeals.length) return ['All three signed.', 'Look up and watch the others.'];
    if (V.done) return ['You are done dealing.', 'Look up. You can still change your mind.'];
    return [V.lastRound ? 'One card for one card.' : 'Who will you trade with?', tip()];
  }
  const tip = () => (V.twist && V.twist.id !== 'quiet' ? V.twist.text : `Honest swap, different goods: +${V.pays.honest} each.`);
  function home() {
    const [q, sub] = homeAsk();
    return { el: h('div.screen.home' + (V.phase === 'last' ? '.lastcall' : ''), ask(q, sub), h('div.tiles', V.deals.map(tile)), handStrip()) };
  }

  // ---------- patron ----------
  function patron() {
    const stage = h('div.envelope'), line = h('p.sub'), done = V.ready;
    const got = button('go', 'tick', 'Got it', () => { got.disabled = true; act({ type: 'ready' }).then((r) => { if (r && r.error) got.disabled = false; }); }, { disabled: !patron.met });
    const rest = () => { stage.replaceChildren(A.envelope({ player: players[you], state: done ? 'sealed' : 'unsealed' })); line.textContent = done ? 'You can look again at any time.' : 'Somebody rich is paying you in secret.'; };
    const b = hold(button('alt.look', 'hidden', 'Hold to look', null), () => { const p = V.secrets.patron; stage.replaceChildren(A.patronCard(p.good)); line.textContent = `Every ${what(p.good)} card you sell pays 2 secret coins at the end. Keep this to yourself.`; patron.met = true; }, () => { rest(); got.disabled = false; });
    rest();
    return { el: h('div.screen.patron', ask(done ? 'Your secret is safe.' : 'Who do you work for?'), line, stage, b, done ? h('p.wait', 'Look up. The others are still reading.') : got) };
  }

  // ---------- who is lying ----------
  let pick; // my own choice, shown at once while the message travels
  function candle() {
    const c = V.candle, groups = [];
    for (const x of c.choices) { let g = groups.find((y) => y.place === x.place); if (!g) groups.push(g = { place: x.place, sides: [] }); g.sides.push(x); }
    if (V.done) return { el: h('div.screen.watch', h('div.scene', A.waitScene('trust')), ask('Locked in. Look innocent.', 'Look up. Is anybody sweating?'), button('alt', 'change', 'Change my mind', () => act({ type: 'setDone', on: false, phase: 'candle' }))) };
    const same = (a, b) => !!a && !!b && a.place === b.place && a.signer === b.signer;
    const buttons = [];
    const half = (x) => { const b = h('button.sig', { 'aria-label': `${name(x.signer)}'s name, promised to ${name(x.other)}${x.twice.length ? `, ${twiceTag(x.twice)}` : ''}`, onclick: () => { pick = same(pick, x) ? null : { place: x.place, signer: x.signer }; paint(); act({ type: 'candlePick', ...(pick || { pass: true }) }).then((r) => { if (r && r.error && V.candle) { pick = V.candle.pick; paint(); } }); } },
      h('span.hand1', token(players[x.signer], 18), A.signatureArt(name(x.signer), { width: 112, height: 36, hand: x.signer, seed: x.place })),
      h('span.prm', icons(x, 28), x.twice.length > 0 && h('b.red', twiceTag(x.twice))), !x.vials && h('small', 'had no vanishing ink')); buttons.push([b, x]); return b; };
    const mine = (g) => { const d = V.deals.find((y) => y.place === g.place); return h('div.sig.own', h('span.hand1', token(players[you], 18), h('small', 'your own')), d && h('span.prm', icons(d.give, 28))); };
    const list = h('div.contracts' + (groups.length > 4 ? '.many' : ''), groups.map((g) => { const bg = A.parchment(340, 104, { seed: g.place * 13 }); bg.setAttribute('preserveAspectRatio', 'none'); const seats = g.sides.length === 1 ? [g.sides[0].signer, you].sort() : null; return h('div.contract', bg, seats ? seats.map((s) => (s === you ? mine(g) : half(g.sides[0]))) : g.sides.map(half)); }));
    const line = h('p.stake'), send = h('span'), lock = h('button.go', { onclick: () => act({ type: 'setDone', on: true, phase: 'candle' }) }, A.icon('candle', { size: 34 }), send);
    const paint = () => {
      buttons.forEach(([b, x]) => { const on = same(pick, x); b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); });
      const x = c.choices.find((y) => same(pick, y)); lock.classList.toggle('nobody', !x); send.textContent = x ? `Accuse ${name(x.signer)}` : 'Accuse nobody';
      line.replaceChildren(h('b', `Fake: win ${V.pays.fake}. Honest: pay ${V.pays.wrong}.`), h('span', !x ? 'Tap a name, or trust everybody.' : x.other === you ? 'Torn up if fake. Counts when time is up.' : 'Counts when time is up. Tap again to undo.'));
    };
    paint();
    return { el: h('div.screen.candle' + (groups.length > 4 ? '.crowd' : ''), ask('Whose signature is fake?', groups.length < 4 && 'Under each name: what they promised.'), list, h('div.foot', line, lock)) };
  }

  // ---------- eyes on the table ----------
  function watch() {
    const [scene, q, sub] = {
      deal: V.lastRound ? ['ledger', 'Last round. Goods sell for double.', 'One card for one card now, and no coins.'] : ['watch', 'Look up. New goods are arriving.', `Round ${V.round} of ${V.rounds}`],
      show: ['watch', 'The candles are lit.', 'Eyes on the table.'], reveal: ['watch', 'Did they mean it?', 'Eyes on the table.'],
      market: ['ledger', 'Look up. The goods are being sold.', 'Your sums come here in a moment.'],
      swindle: ['watch', 'Eyes on the table.', 'Somebody may owe somebody an apology.'], unmask: ['watch', 'Who was working for whom?', 'Say your guess out loud before it opens.'],
    }[V.phase] || ['watch', 'Eyes on the table.', ''];
    return { el: h('div.screen.watch', h('div.scene', A.waitScene(scene)), ask(q, sub)) };
  }

  // ---------- sums ----------
  const signedNumber = (n) => (n > 0 ? '+' : n < 0 ? '\u2212' : '') + Math.abs(n);
  const entry = (label, n, cls = '') => h('div.entry' + cls, h('span', label), h('b', typeof n === 'number' ? signedNumber(n) : n));
  function market() {
    const m = V.market, made = m.end - m.start, rows = m.sales.sets.map((s) => h('div.entry', h('span.set', Array.from({ length: s.count }, () => A.goodIcon(s.good, { size: 28 })), h('span', `${s.count} ${what(s.good)}`)), h('b', signedNumber(s.coins))));
    if (!m.sales.sets.length) rows.push(entry('Nothing to sell', 0));
    if (m.sales.basket) rows.push(entry('Full basket', m.sales.basket));
    if (m.bonus) rows.push(entry('Honest swaps', m.bonus)); if (m.contracts) rows.push(entry('Coins in contracts', m.contracts)); const won = m.payments.filter((p) => p.to === you), paid = m.payments.filter((p) => p.from === you), sum = (l) => l.reduce((a, p) => a + p.paid, 0);
    if (won.length) rows.push(entry(`Won from ${and(won.map((p) => name(p.from)))}`, sum(won))); if (paid.length) rows.push(entry(`Fine to ${and(paid.map((p) => name(p.to)))}`, -sum(paid)));
    const next = V.yourMove ? button('go', 'next', V.lastRound ? 'Open the envelopes' : 'Next round', () => { next.disabled = true; act({ type: 'next' }).then((r) => { if (r && r.error) next.disabled = false; }); }) : h('p.wait', 'Look up. The others are still counting.');
    return { el: h('div.screen.market', ask(made > 0 ? `You made ${plural(made, 'coin')}.` : made < 0 ? `You lost ${plural(-made, 'coin')}.` : 'You made nothing at all.', m.fooledBy.length > 0 && `${and(m.fooledBy.map(name))} gave you nothing. Vanishing ink!`), paper('book', 17, null, rows, h('div.entry.total', h('span', 'You now have'), A.coin({ size: 58, label: m.end }))), h('p.aside', 'Your patron is counting separately.'), next) };
  }
  function result() {
    const r = V.result, p = V.secrets.patron, level = r.won;
    return { el: h('div.screen.result', h('div.portrait' + (level ? '.won' : ''), level && A.laurel({ class: 'wreath' }), A.patronPortrait(p.good)), ask(r.won ? `You ${r.shared ? 'share the win' : 'win'}, with ${r.total}!` : `You came ${nth(r.place)}, with ${r.total}.`, r.thanks),
      paper('book', 29, null, entry('On the table', String(r.coins)), entry(`From ${p.name}`, String(r.patronCoins)), entry('Unused ink', String(r.vials)), h('div.entry.total', h('span', 'Your fortune'), A.coin({ size: 58, label: r.total }))), h('p.aside', 'Look up for the awards.')) };
  }

  // ---------- which screen ----------
  const dealing = () => V.phase === 'bargain' || V.phase === 'last';
  function choose() {
    if (V.phase === 'patron') return ['patron' + V.ready, patron];
    if (V.phase === 'candle') return ['candle' + V.done + V.round, candle];
    if (V.phase === 'market' && V.market) return ['sums' + V.round + V.yourMove, market];
    if (V.phase === 'end' && V.result) return ['end', result];
    if (!dealing()) return [V.phase + V.round, watch];
    const d = open != null && V.deals.find((x) => x.place === open);
    if (d && d.status !== 'closed' && (V.phase === 'bargain' || d.live || d.status === 'signed')) {
      if (d.status === 'signed') return [JSON.stringify(['signed', d.place, d.giveTwice, d.getTwice]), () => signedDeal(d)];
      if (d.status === 'empty' || mode === 'build') return ['build' + d.place + '/' + V.round, () => builder(d)];
      return [JSON.stringify([d.place, mode, d.rev, d.from, d.tile, !!crossed[d.place]]), () => (d.from === you ? sent(d) : received(d))];
    }
    open = null; mode = 'view';
    return [JSON.stringify(['home', V.phase, V.done, V.players[you], V.deals.map((x) => [x.tile, x.rev, x.live, x.getTwice, !!started(drafts[x.place]), V.players[x.with].cards])]), home];
  }
  function draw() {
    if (!V) return;
    const barFor = !['patron', 'end'].includes(V.phase) && !(dealing() && open != null);
    if (V.round !== draftRound) { drafts = {}; crossed = {}; seenRev = {}; open = null; mode = 'view'; draftRound = V.round; if (dealing()) load(); else save(); }
    if (!dealing() && !busy) { open = null; mode = 'view'; }
    if (!busy) { // while the quill is writing, the page underneath stays as it is
      const [key, make] = choose();
      if (key !== screenKey) {
        if (fingerAt && performance.now() - fingerAt < 700 && screen && V.phase === screen.phase) { clearTimeout(late); late = setTimeout(() => { late = 0; draw(); }, 700); return; }
        const kind = key.replace(/[^a-z].*$/i, ''), top = box.scrollTop, same = screen && screen.kind === kind + V.phase;
        screenKey = key; screen = make(); screen.kind = kind + V.phase; screen.phase = V.phase;
        box.replaceChildren(screen.el); dropLost(); if (same) { box.scrollTop = top; screen.el.classList.add('still'); }
      } else if (screen.update) screen.update();
    }
    const showBar = barFor && !(dealing() && open != null);
    bar.hidden = !showBar; if (!showBar && showing === 'bar') dropHolds();
    lever.hidden = V.phase !== 'bargain'; bar.classList.toggle('solo', V.phase !== 'bargain');
    paintBar(V.done);
    frame.classList.toggle('dark', ['candle', 'show', 'reveal', 'swindle'].includes(V.phase));
    frame.classList.toggle('tea', !!info.paused && !info.over); box.inert = !!info.paused && !info.over; lever.disabled = !!info.paused;
    if (showing) drawSecrets();
  }

  return {
    render(view, i) {
      const phase = V && V.phase; V = view; info = i || {};
      if (V.phase === 'patron' && phase !== 'patron') patron.met = V.ready;
      if (V.phase === 'candle' && phase !== 'candle') pick = V.candle.pick;
      if (V.phase === 'bargain' && phase === 'bargain' && wasDone && !V.done && askedDone !== false) api.toast('You are back in business.');
      if (V.done !== wasDone) askedDone = null; wasDone = V.done;
      draw();
    },
    destroy() {
      dropHolds(); clearTimeout(late); document.removeEventListener('visibilitychange', onHide); removeEventListener('pagehide', dropHolds); removeEventListener('blur', dropHolds);
      removeEventListener('pointerup', up, true); removeEventListener('pointercancel', up, true);
    },
  };
}
