// Nothing Here But Sand! The private page each captain holds. See VIEWS.md for the data and ART.md for the look.
// Four regions (head, body, foot, tabs) are redrawn separately and only when their own content changes,
// so nothing moves under a finger when somebody else acts.
import * as A from './art.js';

const K = A.PALETTE;
const and = (list) => (list.length < 2 ? list.join('') : list.slice(0, -1).join(', ') + ' and ' + list[list.length - 1]);
const LINES = { sand: 'Nothing here but sand!', found: 'I found it!' };

export function mount(root, api) {
  const { h, token, players, you } = api, me = players[you];
  const name = (seat) => players[seat].name;
  const others = players.filter((p) => p.seat !== you);
  const mark = (seat, size = 22) => token(players[seat], size);

  let v = null, tab = 'now', turn = '', screenId = '', busy = false;
  let draft = { key: '', stage: 'who', to: null, spot: null, card: null }, pick = { key: '', spot: null }, seen = '', drop = null, map = null;

  const page = h('div.page'), head = h('header.head'), body = h('main.body'), foot = h('div.foot'), tabs = h('nav.tabs', { 'aria-label': 'Notebook' });
  root.append(h('style', A.MOTION), page, h('div.edge', { style: { '--me': me.color } }), h('div.sheet', head, body, foot, tabs));
  const paper = A.phonePage({ w: 390, h: 780 }); paper.setAttribute('preserveAspectRatio', 'none'); page.append(paper);

  // ---------- plumbing ----------
  function put(region, key, build) {
    if (region.nhKey === key) return false;
    if (region === body) { letGo(); if (map) { map.close(); map = null; } }
    region.nhKey = key; region.replaceChildren(...[build()].flat(3).filter(Boolean)); return true;
  }
  async function act(action) { if (busy) return; busy = true; try { return await api.act(action); } finally { busy = false; } }
  function letGo() { if (drop) drop(); }
  const hidden = () => letGo();
  document.addEventListener('visibilitychange', hidden); addEventListener('blur', hidden); addEventListener('pagehide', hidden);

  // ---------- pieces ----------
  const plank = (text, onclick, o = {}) => h('button.plank', { type: 'button', onclick, disabled: o.off, class: o.quiet && 'quiet' }, text);
  const strong = (text) => h('strong', text);

  function vignette(sky, ground, ...pieces) { // a small framed picture, printed on the page
    const frame = 'M6 -61C90 -66 250 -62 334 -65C337 30 333 150 335 215C240 219 100 213 7 217C3 130 8 20 6 -61Z', id = 'nhv' + Math.random().toString(36).slice(2, 8);
    const cloud = (x, y, z) => h('path', { d: 'M8 34C-2 34 -2 18 12 19C12 4 34 0 42 12C52 2 72 8 70 21C86 18 88 34 76 34Z', fill: '#FFFDF4', opacity: 0.85, transform: `translate(${x} ${y}) scale(${z})` });
    const lines = (y, c) => h('path', { d: `M20 ${y}c10 -7 20 -7 30 0s20 7 30 0M150 ${y + 10}c10 -7 20 -7 30 0s20 7 30 0M256 ${y - 3}c10 -7 20 -7 30 0s20 7 30 0`, fill: 'none', stroke: c, 'stroke-width': 2.6, 'stroke-linecap': 'round' });
    return h('svg.vignette', { viewBox: '0 -70 340 292', 'aria-hidden': 'true' }, h('path', { d: frame, fill: K.ink, opacity: 0.22, transform: 'translate(4 5)' }),
      h('clipPath', { id }, h('path', { d: frame })), h('g', { 'clip-path': `url(#${id})` },
        h('rect', { y: -70, width: 340, height: 292, fill: sky }), cloud(206, -26, 1), cloud(18, 12, 0.7), h('path', { d: 'M0 112C60 106 110 116 170 111C240 105 290 116 340 110V222H0Z', fill: K.sea }), lines(130, K.seaLight),
        ground === 'sea' ? lines(176, K.seaDeep) : [h('path', { d: 'M0 162C70 142 150 160 210 150C270 142 310 152 340 146V222H0Z', fill: K.beachLight }), h('path', { d: 'M0 168C70 148 150 166 210 156C270 148 310 158 340 152V222H0Z', fill: K.beach }), h('path', { d: 'M24 196c12 -5 24 -5 34 0M262 190c12 -5 26 -5 36 1M150 208c10 -4 20 -4 28 0', fill: 'none', stroke: K.beachShade, 'stroke-width': 2.6, 'stroke-linecap': 'round' })],
        ...pieces),
      h('path', { d: frame, fill: 'none', stroke: K.ink, 'stroke-width': 3, 'stroke-linejoin': 'round' }), h('path', { d: frame, fill: 'none', stroke: K.ink, 'stroke-width': 1.6, transform: 'translate(1.4 1.6)' }));
  }
  const picture = (...kids) => h('div.picture', ...kids);
  const eyesUp = () => picture(A.lookUp({ player: me, size: 300 }));

  const placeIcons = (s, size) => h('span.icons', A.featureIcon(s.side, { size }), A.featureIcon(s.coast, { size }), A.featuresOf(s).map((f) => A.featureIcon(f, { size })));
  const saysWhat = (clue, size = 42) => h('div.says', A.clueIcon(clue, { size }), h('span', clue.text));
  const origin = (card, who) => h('span.origin', { class: card }, card === 'own' ? 'Your true clue' : card === 'forged' ? 'Forged' : `${who} told you this`);

  function letter(b) { // a bottle somebody sent me. It never hints that the phone knows more than its reader
    const s = v.spots[b.spot], m = v.map[b.spot];
    return h('article.letter', h('p.invite', mark(b.from, 19), ' ', h('b', name(b.from)), ' says: dig with me at', strong(s.name)), placeIcons(s, 27), (m.empty || m.clueSaysNo) && h('p.where', m.empty ? 'That spot is stamped EMPTY.' : 'Your own clue rules that spot out.'),
      saysWhat(b.clue),
      h('button.switch', { type: 'button', role: 'switch', 'aria-checked': String(b.on), class: b.on && 'on', onclick: () => act({ type: 'switch', bottle: b.id, on: !b.on }) }, h('span', 'Use this clue on my map'), h('i', h('u'))));
  }
  const pity = (p) => h('article.pity', A.parrot({ pose: 'whisper', size: 82 }), h('p', p.text));
  const sent = (b) => h('p.sent', h('span', 'You wrote to ', mark(b.to, 18), ' ', h('b', name(b.to)), ': '), `${v.spots[b.spot].name}. `, `${b.clue.text} `, origin(b.card, b.passedFrom != null && name(b.passedFrom)));
  const fedUp = (text) => v.fedUpWith != null && h('p.fedup', A.stormCloud({ size: 46 }), h('span', text || `You and ${name(v.fedUpWith)} are fed up today. If just you two meet, nobody digs.`));
  const lastDay = () => v.day === v.days && h('p.lastday', 'Last day! Lift it now or the tide takes it.');
  const fibbing = () => v.contradiction && h('p.fib', "These can't all be true. Somebody is fibbing. Switch one off.");
  const clueStrip = (cls) => v.clue && h('div.strip', { class: cls }, A.clueIcon(v.clue, { size: 40 }), h('span', h('small', 'Your true clue'), h('b', v.clue.text)));

  // The same shut card for every result. The words exist on the page only while a finger is down
  function holdCard(text, title, onSeen) {
    const words = h('b.words'), hint = h('span.hint', 'Hold to peek');
    let timer = 0, t = 0;
    const up = () => {
      if (drop !== up) return; drop = null; clearTimeout(timer); btn.classList.remove('open'); words.textContent = '';
      hint.textContent = Date.now() - t < 320 ? 'Keep your finger on it' : 'Hold to peek';
    };
    const down = () => { letGo(); drop = up; t = Date.now(); words.textContent = text; btn.classList.add('open'); timer = setTimeout(() => onSeen && onSeen(), 320); };
    const btn = h('button.hold', { type: 'button', 'aria-label': `${title}. Hold to peek`, oncontextmenu: (e) => e.preventDefault(),
      onpointerdown: (e) => { if (e.button) return; try { btn.setPointerCapture(e.pointerId); } catch {} down(); }, onpointerup: up, onpointercancel: up, onlostpointercapture: up,
      onkeydown: (e) => { if ((e.key === ' ' || e.key === 'Enter') && !e.repeat) { e.preventDefault(); down(); } }, onkeyup: up, onblur: up },
    h('span.shut', A.peekCard({ size: '100%' })), h('span.wide', A.peekCard({ size: '100%', open: true })), words, hint);
    return btn;
  }

  // ---------- the notebook map: a button for every spot ----------
  function makeMap(onTap) {
    const under = h('div.under'), box = h('div.map', under), cells = v.spots.map((s) => {
      const marks = h('span.marks'), el = h('button.spot', { type: 'button', onclick: () => onTap(s.id) }, h('span.view', A.landmark(s.id + 1, { size: 42 })), h('b', s.name), h('span.icons', { class: A.featuresOf(s).length > 3 && 'four' }, A.featuresOf(s).map((f) => A.featureIcon(f, { size: 20 }))), marks, h('em.empty', 'EMPTY'),
        h('svg.cross', { viewBox: '0 0 80 70', preserveAspectRatio: 'none', 'aria-hidden': 'true' }, h('path', { d: 'M8 8C28 24 50 44 73 62M72 7C52 26 30 42 7 64' })));
      box.append(el); return { s, el, marks };
    });
    let size = '';
    const lay = () => {
      const w = box.clientWidth, hh = box.clientHeight; if (!w || !hh || size === w + 'x' + hh) return; size = w + 'x' + hh;
      under.replaceChildren(A.phoneMap({ w, h: hh })); box.classList.toggle('roomy', (hh - 26) / 4 > 116);
      for (const { s, el } of cells) { const r = A.phoneSpotRect(s.id + 1, w, hh); Object.assign(el.style, { left: r.x + 'px', top: r.y + 'px', width: r.w + 'px', height: r.h + 'px' }); }
    };
    const watch = new ResizeObserver(lay); watch.observe(box);
    return { el: box, close: () => watch.disconnect(), update(chosen, can) {
      const post = [...v.bottlesIn, ...v.bottlesOut].filter((b) => b.day === v.day);
      for (const { s, el, marks } of cells) {
        const m = v.map[s.id], digs = v.holes.filter((x) => x.spot === s.id), named = post.filter((b) => b.spot === s.id).map((b) => (b.from == null ? you : b.from));
        const on = { no: (m.clueSaysNo || m.switchSaysNo) && !m.empty, empty: m.empty, pity: m.pity && !m.empty, crossed: m.crossed && !m.empty, chosen: chosen === s.id };
        for (const [k, x] of Object.entries(on)) el.classList.toggle('is-' + k, !!x);
        el.disabled = !can(s.id); if (chosen !== undefined) el.setAttribute('aria-pressed', String(chosen === s.id));
        const key = JSON.stringify([m.empty, m.pity, digs.map((d) => d.seat), named]);
        if (marks.nhKey !== key) { marks.nhKey = key; marks.classList.toggle('many', digs.length + named.length > 2); marks.replaceChildren(...(m.empty ? [] : [on.pity && A.parrot({ size: 17 }), ...digs.map((d) => h('span.dug', A.hole({ size: 27 }), mark(d.seat, 13))), ...named.map((seat) => h('span.named', A.bottle({ state: 'corked', size: 10 }), mark(seat, 14)))].filter(Boolean))); }
        el.setAttribute('aria-label', [s.name, s.side, s.coast, ...A.featuresOf(s), m.empty && 'stamped empty', m.clueSaysNo && 'does not fit your clue', m.crossed && 'crossed out'].filter(Boolean).join(', '));
      }
    } };
  }
  function mapBody(key, chosen, can, onTap, after) { // keeps the same map element while the screen stays the same
    if (put(body, `${key}|${v.voyage.island}`, () => { const made = makeMap(onTap), extra = h('div.after'); body.nhAfter = extra; made.el.nhMade = made; return [made.el, extra]; })) map = body.querySelector('.map').nhMade;
    map.update(chosen, can);
    put(body.nhAfter, JSON.stringify(after[0]), after[1]);
  }

  // ---------- screens ----------
  const title = (key, q, ...sub) => put(head, key, () => [h('h1', { class: q.length > 29 && 'long' }, q), ...sub.flat().filter(Boolean).map((s) => (s instanceof Node ? s : h('p', s)))]);
  const noFoot = () => put(foot, 'none', () => []);
  const idle = (key, q, sub, build = eyesUp) => { title(key, q, sub); put(body, key, build); noFoot(); return key; };
  const sky = () => (v.day === 3 ? '#F6B56E' : v.day === 2 ? K.cream : K.beachLight);

  function harbour() {
    const on = v.aboard, rank = v.captains[you].epithet;
    title('harbour' + on, on ? "You're aboard." : 'Ready to sail?', on ? 'Admire your hat until the others climb on.' : null);
    put(body, 'harbour' + on, () => [picture(vignette(K.beachLight, on ? 'sea' : 'sand', on ? A.ship({ at: [266, 152], scale: 0.55 }) : A.ship({ at: [274, 136], scale: 0.4 }), A.gull({ at: [290, -34], scale: 0.7 }), on && h('path', { d: 'M-4 186C90 180 250 188 344 183V226H-4Z', fill: K.wood, stroke: K.ink, 'stroke-width': 3 }), A.captain(me, { at: [120, 214], scale: 0.92, pose: on ? 'cheer' : 'stand', mood: on ? 'happy' : 'calm' }))), h('p.rank', `Captain ${me.name} `, h('span', rank))]);
    if (on) noFoot(); else put(foot, 'aboard', () => plank('Climb aboard', () => act({ type: 'aboard' })));
    return 'harbour' + on;
  }

  function island() {
    title('island', 'Your true clue', 'Only you can see this. Keep it to yourself.');
    put(body, 'island' + v.voyage.island, () => h('div.bigclue', A.clueIcon(v.clue, { size: 128 }), h('b', v.clue.text), h('p', `One of ${v.spotsLeft} spots hides the chest. The four true clues together leave just one.`)));
    noFoot(); return 'island' + v.voyage.island;
  }

  function bottle() {
    const w = v.write, key = `${v.voyage.island}.${v.day}`;
    if (draft.key !== key) draft = { key, stage: 'who', to: null, spot: null, card: null };
    const hurry = w.grace && h('p.hurry', 'Cork it, Captain! No cork, no bottle.');
    if (w.step === 'sealed') {
      const b = v.bottlesOut.find((x) => x.day === v.day);
      title('sealed', 'Your bottle is corked.', 'Look innocent. You can still use your map.');
      put(body, 'sealed' + key, () => [picture(vignette(sky(), 'sand', A.captain(me, { at: [128, 214], scale: 0.92, pose: 'cross', mood: 'sly' }), A.bottle({ at: [252, 206], scale: 0.62, state: 'corked', player: me }))), b && sent(b)]);
      noFoot(); return 'sealed';
    }
    if (w.step === 'card') {
      if (!w.cards.some((c) => c.id === draft.card)) draft.card = null;
      const chosen = w.cards.find((c) => c.id === draft.card);
      title('card' + w.grace, 'Which clue goes in?', hurry);
      put(body, `card${key}${draft.card}`, () => [
        h('article.letter.mine', h('p.invite', 'To ', mark(w.to, 19), ' ', h('b', name(w.to)), ': dig with me at', strong(v.spots[w.spot].name)), chosen ? saysWhat(chosen.clue, 34) : h('div.says.blank', h('span', 'Pick a clue below'))),
        h('div.cards', w.cards.map((c) => h('button.card', { type: 'button', 'aria-pressed': String(c === chosen), onclick: () => { const top = body.scrollTop; draft.card = c.id; draw(); body.scrollTop = top; } }, A.clueIcon(c.clue, { size: 44 }),
          h('span', origin(c.kind, and(c.from.map(name))), h('b', c.clue.text), c.kind === 'own' && w.tieNote && h('small', w.tieNote), c.kind !== 'passed' && c.from.length > 0 && h('small', c.kind === 'own' ? `${and(c.from.map(name))} told you the same.` : `Made up here. By chance ${and(c.from.map(name))} sent you the same words.`), !c.fits && h('small.warn', `Doesn't fit the spot you named.`))))),
        h('p.fine', { class: w.cards.length > 3 && 'spare' }, 'Forged clues are made up by the computer. One might even be true.')]);
      put(foot, 'cork' + !!chosen, () => plank('Cork it', () => act({ type: 'seal', card: draft.card }), { off: !chosen }));
      return 'card';
    }
    if (draft.stage === 'where' && !w.captains.includes(draft.to)) draft.stage = 'who';
    if (draft.stage === 'who') {
      title(`who${w.grace}${v.day}${v.fedUpWith}`, 'Who gets your bottle?', hurry || lastDay());
      put(body, `who${key}${draft.to}`, () => h('div.crew', others.map((p) => {
        const off = !w.captains.includes(p.seat);
        return h('button.mate', { type: 'button', disabled: off, 'aria-pressed': String(draft.to === p.seat), onclick: () => { draft.to = p.seat; draft.stage = 'where'; draw(); } }, h('span.face', A.bust(p, { size: 112, mood: off ? 'angry' : v.fedUpWith === p.seat ? 'angry' : 'calm' })),
          h('span', h('b', { style: { fontSize: Math.max(14, Math.min(24, 160 / (p.name.length * 0.72))).toFixed(1) + 'px' } }, p.name), ' ', mark(p.seat, 21), h('span.purse', A.coin({ size: 21 }), `${v.captains[p.seat].gold} gold`), off && h('small', 'You wrote here yesterday. Pick someone else.'), !off && v.fedUpWith === p.seat && h('small', 'You are fed up today. If just you two meet, nobody digs.')), v.fedUpWith === p.seat && h('span.cloud', A.stormCloud({ size: 50 })));
      })));
      noFoot(); return 'who';
    }
    title(`where${w.grace}${draft.to}`, `Invite ${name(draft.to)} to dig where?`, hurry);
    mapBody('where' + key, draft.spot, (id) => w.spots.includes(id), (id) => { draft.spot = id; draw(); }, ['where' + (draft.spot == null), () => h('p.fine', draft.spot == null ? "Grey doesn't fit your clue. You may still name it." : "It's only an invitation. You don't have to go yourself.")]);
    put(foot, `deal${draft.spot}`, () => [h('div.pair', h('button.back', { type: 'button', 'aria-label': 'Choose another captain', onclick: () => { draft.stage = 'who'; draw(); } }, 'Back'), plank('Deal my clues', () => act({ type: 'address', to: draft.to, spot: draft.spot }), { off: draft.spot == null })), h('p.fine', 'This locks the captain and the spot.')]);
    return 'where';
  }

  function delivery() {
    const n = v.postDue ? v.postDue.bottles : 0;
    if (n) return idle('post' + n, n > 1 ? `${n} bottles are on their way!` : 'Post is on its way!', 'Look up and see who wrote to you.', () => picture(vignette(sky(), 'sea', A.gull({ at: [66, 46], scale: 0.8 }), Array.from({ length: Math.min(3, n) }, (_, i) => h('g', { class: 'nhs-bob', style: { animationDelay: `${-i * 0.9}s` } }, A.bottle({ at: [[170], [110, 236], [78, 170, 262]][Math.min(3, n) - 1].map((x) => [x, 192 - (i % 2) * 14])[i], scale: 0.78, state: 'floating' }))))));
    return idle('nopost', 'No post for you.', 'The parrot feels sorry for you.', () => picture(vignette(sky(), 'sand', A.captain(me, { at: [112, 214], scale: 0.88, pose: 'shrug' }), A.parrot({ at: [268, 208], scale: 0.7, pose: 'whisper' }))));
  }

  const todaysPost = () => { const got = v.bottlesIn.filter((b) => b.day === v.day), told = v.pities.filter((p) => p.day === v.day), mine = v.bottlesOut.filter((b) => b.day === v.day);
    return [JSON.stringify([v.day, got, told, v.fedUpWith]), () => [got.map(letter), told.map(pity), fedUp(), mine.length ? mine.map(sent) : h('p.sent', 'You sent no bottle today.')]]; };
  function gossip() { title('gossip', 'Listen to the parrot!', 'Look up. Your post is here when it has finished.'); put(body, ...todaysPost()); noFoot(); return 'talk'; }
  function scheme() {
    const on = v.ready[you], late = others.filter((p) => !v.ready[p.seat]).map((p) => p.name);
    title(`scheme${on}${on && late}`, on ? 'Done talking.' : 'What will you tell them?', on ? `Waiting for ${and(late)}. You can still talk.` : 'Read your bottle aloud. Or invent one.');
    put(body, ...todaysPost());
    put(foot, 'ready' + on, () => plank(on ? 'Wait, not yet' : 'Done talking', () => act({ type: 'ready', on: !on }), { quiet: on }));
    return 'talk';
  }

  function dig() {
    const d = v.dig, key = `${v.voyage.island}.${v.day}`; if (pick.key !== key) pick = { key, spot: null };
    if (d.choice != null) {
      title('shovel', 'Shovel up!', 'No changes now. Watch the others choose.');
      put(body, 'shovel' + key, () => [picture(vignette(sky(), 'sand', A.captain(me, { at: [170, 214], scale: 0.92, pose: 'shovel', mood: 'sly' }))), h('p.verdict', 'You dig at ', strong(v.spots[d.choice].name))]);
      noFoot(); return 'shovel';
    }
    if (pick.spot != null && !d.spots.includes(pick.spot)) pick.spot = null;
    title(`dig${d.grace}${key}`, 'Where will you dig?', d.grace ? h('p.hurry', 'Choose now, or you stay behind!') : fedUp() || lastDay() || 'Two or three can lift the chest. Four is a disaster.');
    mapBody('dig' + key, pick.spot, (id) => d.spots.includes(id), (id) => { pick.spot = id; draw(); }, legend());
    put(foot, 'dig' + pick.spot, () => plank(pick.spot == null ? 'Tap a spot' : `Dig at ${v.spots[pick.spot].name}`, () => act({ type: 'dig', spot: pick.spot }), { off: pick.spot == null }));
    return 'dig';
  }
  function legend() { // only explains marks that are on the map right now
    const post = [...v.bottlesIn, ...v.bottlesOut].some((b) => b.day === v.day), dug = v.holes.length > 0;
    return [['legend', post, dug], () => (post || dug) && h('p.legend', post && h('span', A.bottle({ state: 'corked', size: 9 }), 'named in your post'), dug && h('span', A.hole({ size: 27 }), 'somebody dug alone'))];
  }

  function peek() {
    const p = v.peek, key = `${v.voyage.island}.${v.day}`;
    title('peek' + p.done, p.done ? 'Now look bored.' : 'What did you find?', p.done ? 'Look up. The spotlight comes next.' : 'Everybody peeks, so nobody gives the finder away.');
    put(body, 'peek' + key, () => h('div.peek', h('p.day', `Day ${p.day} result`), holdCard(p.text, `Day ${p.day} result`, () => { if (seen !== key) { seen = key; draw(); } })));
    put(foot, 'peek' + p.done + (seen === key), () => (p.done ? h('p.wait', 'Forgot already? Hold it again.') : seen === key ? plank('Seen it', () => act({ type: 'peekDone' })) : h('p.wait', 'Keep your finger on the eye.')));
    return 'peek';
  }

  function spotlight() {
    const s = v.spotlight, who = players[s.seat], key = `spot${v.day}${s.seat}${s.said}`;
    if (!s.you) return idle(key, s.said ? `Do you believe ${who.name}?` : `Watch ${who.name}'s face.`, s.said ? 'Say so. Loudly.' : 'Look up. No mercy.', () => picture(h('div.beam', A.bust(who, { size: 210, mood: 'calm' }))));
    if (s.said) return idle(key, s.said === 'silent' ? 'You said nothing at all.' : 'You said it.', s.said === 'silent' ? 'Interesting.' : 'Keep a straight face.', () => [s.said !== 'silent' && h('div.bubble.told', LINES[s.said]), picture(A.bust(me, { size: 190, mood: 'calm' }))]);
    title(key, 'What will you tell them?', 'True or not. Up to you.');
    put(body, key, () => h('div.speak', ['sand', 'found'].map((line) => h('button.bubble', { type: 'button', onclick: () => act({ type: 'speak', line }) }, LINES[line])), h('div.speaker', A.bust(me, { size: 150, mood: 'calm' }))));
    noFoot(); return key;
  }

  const sunset = () => idle('sunset' + v.day, 'Sleep well, Captain.', 'Found only sand? Tap that spot on your map to cross it off.', () => picture(vignette('#F6B56E', 'sand', h('circle', { cx: 236, cy: 112, r: 34, fill: K.gold, stroke: K.ink, 'stroke-width': 3 }), h('path', { d: 'M0 112C60 106 110 116 170 111C240 105 290 116 340 110V150H0Z', fill: K.sea }), h('path', { d: 'M206 122h60M216 132h42M224 141h26', stroke: K.goldLight, 'stroke-width': 4, 'stroke-linecap': 'round' }), h('path', { d: 'M0 168C70 148 150 166 210 156C270 148 310 158 340 152V222H0Z', fill: K.beach }), A.captain(me, { at: [100, 214], scale: 0.92, pose: 'sleep', mood: 'asleep' }))));

  function scores() {
    const s = v.island, log = v.voyage.log.find((x) => x.n === v.voyage.island), mine = log && log.gains.find((g) => g.seat === you), value = v.voyage.value;
    const why = s.outcome === 'monkeys' ? 'All four dug, so nobody guarded the ship. Nothing for anyone, not even the finder.' : s.outcome === 'tide' ? 'Three days are up. The tide took the chest, so nobody gets gold.' : !mine ? 'The chest came up without you.'
      : log.gains.length === 2 ? `Two of you lifted it: ${mine.share} each.` : `Three of you lifted it: half each${value % 2 ? ', rounded down' : ''}.`;
    return idle(`scores${v.voyage.island}`, s.gain ? `+${s.gain} gold!` : 'No gold this time.', [why, mine && mine.bonus > 0 && `+${mine.bonus} for finding it alone first.`], () => [picture(vignette(K.beachLight, 'sand', s.after ? A.goldPile({ at: [270, 208], scale: 0.8, amount: Math.min(36, s.after) }) : null, A.captain(me, { at: [122, 214], scale: 0.88, pose: s.gain ? 'cheer' : 'shrug', mood: s.gain ? 'happy' : 'calm' }))), h('p.verdict', 'You have ', strong(`${s.after} gold`))]);
  }
  const prize = (big) => h('article.prize', { class: big && 'big' }, A.award(v.award.key, { size: big ? 170 : 104 }), h('b', v.award.title), h('p', v.award.because));
  function ceremony() { return v.award ? idle('prize', 'A prize for you!', 'You earned every bit of it.', () => prize(true)) : idle('noprize', 'Eyes on the table!', 'Here come the prizes nobody wanted.'); }
  function crowned() {
    const won = v.winners.includes(you), gold = v.captains[you].gold;
    return idle('crowned', won ? (v.winners.length > 1 ? 'You share the enormous hat!' : `Admiral ${me.name}!`) : `Well sailed, ${me.name}.`, `You finished with ${gold} gold.`, () => [picture(vignette(K.beachLight, 'sand', gold ? A.goldPile({ at: [272, 208], scale: 0.7, amount: Math.min(36, gold) }) : null, A.captain(me, { at: [132, 214], scale: 0.72, pose: won ? 'cheer' : 'stand', mood: 'happy', bare: won }), won && A.admiralHat({ at: [132, 101], scale: 0.62 }))), v.award && prize()]);
  }

  // ---------- notebook tabs ----------
  function bookMap() {
    title('bookmap' + JSON.stringify([v.clue, v.contradiction, v.spotsLeft]), v.spotsLeft === 1 ? '1 spot could be right' : `${v.spotsLeft} spots could be right`, clueStrip(), fibbing());
    const l = legend(), sandy = v.results.length > 0;
    mapBody('book', undefined, (id) => !v.map[id].empty, (id) => act({ type: 'cross', spot: id, on: !v.map[id].crossed }), [[l[0], sandy], () => [h('p.fine', sandy ? 'Found only sand? Tap that spot to cross it off.' : 'Tap a spot to cross it off. Tap again to undo.'), l[1]()]]);
  }
  function bookPost() {
    title('bookpost' + v.contradiction, 'Your bottles', fibbing());
    const days = [...new Set([...v.bottlesIn, ...v.bottlesOut, ...v.pities].map((x) => x.day))].sort((a, b) => b - a);
    put(body, 'bookpost' + JSON.stringify([v.voyage.island, v.bottlesIn, v.bottlesOut, v.pities, v.stamps]), () => days.length ? days.map((d) => [h('h2', d === v.day ? 'Today' : `Day ${d}`), v.bottlesIn.filter((b) => b.day === d).map(letter), v.pities.filter((p) => p.day === d).map(pity), v.bottlesOut.filter((b) => b.day === d).map(sent)])
      : [picture(A.bottle({ state: 'empty', size: 90 })), h('p.none', 'No post yet on this island.')]);
  }
  function bookDigs() {
    title('bookdigs', 'My digs', v.results.length ? 'Hold a card to look again.' : null);
    put(body, 'bookdigs' + JSON.stringify([v.voyage.island, v.results]), () => v.results.length ? h('div.digs', v.results.slice().reverse().map((r) => { const at = `Day ${r.day}: ${r.spot == null ? 'you stayed behind' : v.spots[r.spot].name}`; return h('section', h('h2', at), holdCard(r.text, at)); }))
      : [picture(A.hole({ size: 170 })), h('p.none', 'You have not dug here yet.')]);
  }

  const NOW = { bottle: ['Write', () => A.quill({ size: 26 }), 'Back to your bottle'], scheme: ['Talk', () => A.bust(me, { size: 30 })], dig: ['Dig', () => A.spade({ size: 11 }), 'Back to digging'], peek: ['Peek', () => A.spade({ size: 11 }), 'Back to your result'], spotlight: ['Speak', () => A.bust(me, { size: 30 }), 'Back to the spotlight'] };
  const SCREENS = { harbour, island, bottle, delivery, gossip, scheme, dig, peek, spotlight, sunset, 'inquest-scores': scores, ceremony, crowned };

  function draw() {
    const book = v.map.length > 0; if (!book) tab = 'now';
    const call = v.yourMove && !(v.peek && v.peek.done), now = NOW[v.yourMove ? v.phase : ''] || ['Now', () => A.bust(me, { size: 30 })];
    let id = tab;
    if (tab === 'map') bookMap(); else if (tab === 'bottles') bookPost(); else if (tab === 'digs') bookDigs();
    else id = (SCREENS[v.phase] || (() => idle('eyes' + v.phase.startsWith('inquest'), 'Eyes on the table!', v.phase.startsWith('inquest') ? 'All secrets are coming out.' : 'Off you all go. What will come up?')))();
    if (tab !== 'now') { if (call && now[2]) put(foot, 'return' + now[2], () => plank(now[2], () => { tab = 'now'; draw(); })); else noFoot(); }
    tabs.hidden = !book;
    put(tabs, JSON.stringify([tab, now[0], call, book]), () => book && [['now', now[0], now[1]], ['map', 'Map', () => A.tabIcon('map', { size: 30 })], ['bottles', 'Bottles', () => A.tabIcon('bottles', { size: 30 })], ['digs', 'My digs', () => A.tabIcon('holes', { size: 30 })]]
      .map(([key, label, icon]) => h('button', { type: 'button', 'aria-current': tab === key ? 'page' : null, class: key === 'now' && call && tab !== 'now' && 'call', onclick: () => { tab = key; draw(); } }, h('span', icon()), label)));
    if (id !== screenId) { screenId = id; body.scrollTop = 0; body.classList.remove('enter'); void body.offsetWidth; body.classList.add('enter'); }
  }

  return {
    render(view) {
      v = view;
      const next = [v.voyage.island, v.day, v.phase, v.spotlight ? v.spotlight.seat : ''].join('.');
      if (next !== turn) { letGo(); if (!(v.phase === 'scheme' && turn.includes('gossip'))) tab = 'now'; turn = next; } // a new moment starts on its own page; reading the map through the parrot's speech is fine
      draw();
    },
    destroy() { letGo(); if (map) map.close(); document.removeEventListener('visibilitychange', hidden); removeEventListener('blur', hidden); removeEventListener('pagehide', hidden); },
  };
}
