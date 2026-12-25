// Ten Thousand Winters: the private phone. A top question, one thing to do, and a dock at the foot
// with the one button that shows secrets, only for as long as a finger rests on it.
import * as A from './art.js';

const EASY = /^[A-Za-z0-9 +\-=.,'!?:/]*$/; // what the carved alphabet can write
const TOO_SMALL = 'A little more, please. This is meant to last ten thousand years.';
const r1 = (n) => Math.round(n * 10) / 10;
const store = {
  get(k) { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} },
  tidy(keep) { try { for (const k of Object.keys(localStorage)) if (k.startsWith('ttw-pad-') && k !== keep) localStorage.removeItem(k); } catch {} },
};
const lengthOf = (s) => { let n = 0; for (let i = 2; i < s.length; i += 2) n += Math.hypot(s[i] - s[i - 2], s[i + 1] - s[i - 1]); return n; };
function tooSmall(strokes) {
  let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9, total = 0;
  for (const s of strokes) { total += lengthOf(s); for (let i = 0; i < s.length; i += 2) { x0 = Math.min(x0, s[i]); x1 = Math.max(x1, s[i]); y0 = Math.min(y0, s[i + 1]); y1 = Math.max(y1, s[i + 1]); } }
  return total < 250 || Math.max(x1 - x0, y1 - y0) < 120;
}

export function mount(root, api) {
  const { h, you, toast, token } = api, P = (s) => api.players[s], nameOf = (s) => P(s).name, me = P(you);
  let view = null, info = {}, cur = { key: '' }, holding = false, gone = false, timers = new Set();
  const drafts = new Map(); // choices not sent yet, kept by round
  const draft = (key) => { if (!drafts.has(key)) { drafts.clear(); drafts.set(key, {}); } return drafts.get(key); };
  const later = (fn, ms) => { const t = setTimeout(() => { timers.delete(t); fn(); }, ms); timers.add(t); };

  // ---------- stone behind every control ----------
  const facts = new WeakMap();
  const paint = (el) => {
    const f = facts.get(el), w = el.offsetWidth, ht = el.offsetHeight, k = `${w} ${ht} ${f.tone}`; if (!w || !ht || f.done === k) return;
    f.done = k; f.bg.replaceChildren(A.plaque({ w, h: ht, tone: f.tone, seed: f.seed, chipped: !el.classList.contains('framed') }));
  };
  const sizes = new ResizeObserver((list) => { for (const e of list) { const f = facts.get(e.target); if (f) paint(e.target); else if (e.target.onsize) e.target.onsize(); } });
  function onStone(el, tone = 'sand', seed = 1) {
    const bg = h('span.bg', { 'aria-hidden': 'true' }); el.prepend(bg); facts.set(el, { tone, seed, bg, done: '' }); el.dataset.tone = tone; sizes.observe(el); return el;
  }
  const tone = (el, t) => { const f = facts.get(el); if (f.tone === t) return; f.tone = t; el.dataset.tone = t; paint(el); };
  const put = (el, ...kids) => el.replaceChildren(...kids.flat(9).filter((k) => k != null && k !== false && k !== ''));

  // ---------- small parts ----------
  function title(text, { size = 27, tone: t = 'bone' } = {}) {
    const el = h('h1.title', { 'aria-label': text });
    if (!EASY.test(text)) { el.classList.add('plain'); el.append(text); return el; }
    const room = (root.clientWidth || 360) - 28, one = room / (text.length * 0.77); if (one >= 22.8) size = Math.min(size, one); // rather one slightly smaller line than two
    const most = Math.floor(room / (size * 0.77) + 0.01), lines = [''];
    for (const w of text.split(' ')) { const l = lines.length - 1; if (lines[l] && (lines[l] + ' ' + w).length > most) lines.push(w); else lines[l] += (lines[l] ? ' ' : '') + w; }
    el.append(...lines.map((l) => { const s = A.carvedText(l, { size, tone: t }); s.setAttribute('aria-hidden', 'true'); return s; })); return el;
  }
  const say = (...kids) => h('p.say', kids);
  const who = (seat, size = 19) => h('span.who', token(P(seat), size), seat === you ? 'you' : nameOf(seat));
  const people = (seats) => seats.map((s, i) => [i ? (i === seats.length - 1 ? ' and ' : ', ') : '', who(s)]);
  const picture = (kind, seat = you) => h('div.pic', A.vignette(kind, P(seat), { era: view.chapter }));
  function button(label, { tone: t = 'sand', icon, onclick, cls = '', under = '', seed = 3 } = {}) {
    const text = h('b', label), small = h('small', under), pic = h('span.ico', icon ? A.icon(icon, { size: 24 }) : ''); small.hidden = !under; pic.hidden = !icon;
    const el = onStone(h('button.btn-stone', { type: 'button', class: cls, onclick: () => { if (!el.disabled) onclick(); } }, pic, h('span.txt', text, small)), t, seed);
    let on = true, busy = false; const live = () => { el.disabled = !on || busy; tone(el, on ? t : 'dark'); };
    return { el, label(s) { if (text.textContent !== s) text.textContent = s; }, under(s) { if (small.textContent !== s) small.textContent = s; small.hidden = !s; }, on(v) { on = !!v; live(); }, busy(v) { busy = v; el.classList.toggle('is-busy', v); live(); } };
  }
  async function send(b, action) { // the button rests until the next screen arrives, and comes back at once if the Mac refuses
    b.busy(true); const r = await api.act(await action), ok = !(r && r.error); if (ok) later(() => b.busy(false), 1500); else if (!gone) b.busy(false); return ok;
  }
  const waitingFor = () => {
    const el = h('p.say.wait');
    el.fill = (v) => { const others = v.waiting.filter((s) => s !== you); put(el, others.length ? ['Waiting for ', people(others), '.'] : ''); };
    el.fill(view); return el;
  };
  const nudge = (v) => (v.waiting.length === 1 && v.waiting[0] === you ? 'The whole cave is waiting for you.' : '');

  // ---------- the frame ----------
  const cave = h('div.cave'), main = h('div.main'), peek = h('div.peek', { 'aria-live': 'off' }), ask = h('div.ask'), side = h('div.side'), tokens = h('div.tokens');
  const holdText = h('b'), holdSmall = h('small', 'Keep your finger on it');
  const hold = onStone(h('button.hold', { type: 'button' }, h('span.ico', A.icon('hold', { size: 28 })), h('span.txt', holdText, holdSmall)), 'dark', 8);
  const dock = h('div.dock', hold, side);
  peek.hidden = true; ask.hidden = true;
  const page = h('div.page', cave, main, dock, peek, ask, h('div.upright', h('p', 'Turn me upright, please.')));
  root.append(A.artStyles(), page);

  // Secrets are drawn when the finger lands and thrown away when it lifts
  let since = 0;
  const show = () => { const c = secrets(view); if (!c) return hide(); put(peek, c); peek.hidden = false; };
  const hide = () => {
    if (!holding) return; holding = false; const long = performance.now() - since > 350;
    peek.hidden = true; peek.replaceChildren(); page.classList.remove('is-peeking');
    if (long) { if (cur.seen) cur.seen(); } else { hold.classList.add('is-short'); later(() => hold.classList.remove('is-short'), 1600); }
  };
  hold.addEventListener('pointerdown', (e) => {
    if (holding || !view || (e.pointerType === 'mouse' && e.button)) return; e.preventDefault(); try { hold.setPointerCapture(e.pointerId); } catch {}
    holding = true; since = performance.now(); page.classList.add('is-peeking'); show();
  });
  for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) hold.addEventListener(n, hide);
  const away = () => { hide(); if (cur.away) cur.away(); }, unseen = () => { if (document.visibilityState !== 'visible') away(); };
  addEventListener('blur', away); addEventListener('pagehide', away); document.addEventListener('visibilitychange', unseen);
  const calm = (e) => e.preventDefault();
  root.addEventListener('contextmenu', calm); hold.addEventListener('touchstart', calm, { passive: false });

  // ---------- what a held finger shows ----------
  const slab = (strokes, extra) => { const s = A.slab({ variant: you, strokes }); if (extra) s.append(extra); return h('div.slab', s); };
  const beside = (label, icon, strokes, extra) => h('div.pair', h('div.cap', icon && A.icon(icon, { size: 34 }), label), slab(strokes, extra));
  function wordCard(v, big) {
    if (!v.secret) return null;
    const { word, lookalikes } = v.secret;
    return onStone(h('div.word-card', { class: big ? 'big' : '' }, h('span.txt', big && h('small', 'Your word'), h('span.the-word', { 'aria-label': word }, A.carvedText(word, { size: big ? 40 : 25, tone: 'groove', weight: 1.1 })), h('small', 'Must not look like'), h('b.not', lookalikes.join(', ')))), 'sand', 12);
  }
  function secrets(v) {
    if (v.phase === 'carve') return [wordCard(v, true)];
    if (v.carver) {
      const o = (v.carver.options || []).find((x) => x.stroke === draft(readKey(v)).line);
      if (o) return [h('p.say', `Line ${o.stroke + 1} would come back in gold`), slab(v.carver.ruin, A.carving(o.gold ? [o.gold] : [])), wordCard(v)];
      return [h('p.say', 'As you carved it'), slab(v.carver.original), wordCard(v)];
    }
    if (v.preview) return v.preview.after ? [beside('Now', null, v.preview.now), beside(['After ', v.preview.next.name], v.preview.next.id, v.preview.after), wordCard(v)] : [h('p.say', 'Your stone now'), slab(v.preview.now), wordCard(v)];
    return v.secret ? [wordCard(v, true)] : null;
  }
  function holdLabel(v) {
    if (v.phase === 'carve') return 'Hold to see my word';
    if (v.carver) return v.carver.options ? `Hold to see line ${(draft(readKey(v)).line ?? 0) + 1} in gold` : 'Hold to see the original';
    if (v.preview) return v.phase === 'strike' ? 'Hold to see the damage' : 'Hold to see my stone';
    return 'Hold to see my word';
  }
  function drawDock(v) {
    const has = !!(v.secret || v.preview || v.carver); hold.hidden = !has; if (!has) hide();
    const l = holdLabel(v); if (holdText.textContent !== l) holdText.textContent = l;
    side.hidden = v.phase === 'chapterOpen' || !!v.end; dock.hidden = side.hidden && !has;
    const c = v.cloak.state, k = `${c} ${v.memory} ${!!cur.side}`; if (side.dataset.k === k && !cur.side) return; side.dataset.k = k;
    if (cur.side) { if (side.firstChild !== cur.side) put(side, cur.side); return; }
    put(tokens, h('span.tok', { class: c }, A.cloakToken({ size: 36, state: c === 'spent' ? 'spent' : 'ready' }), h('small', c === 'spent' ? 'used' : c === 'placed' ? 'placed' : 'Cloak')), h('span.tok', { class: v.memory ? 'ready' : 'spent' }, A.memoryToken({ size: 36, state: v.memory ? 'ready' : 'spent' }), h('small', v.memory ? 'Memory' : 'used')));
    put(side, tokens);
  }
  function confirm(question, more, yes, no, fn) {
    const y = button(yes, { tone: 'gold', icon: 'tick', onclick: async () => { if (await send(y, fn())) close(); } }), close = () => { ask.hidden = true; ask.replaceChildren(); };
    const n = button(no, { onclick: close, seed: 5 });
    put(ask, h('div.ask-in', title(question), say(more), y.el, n.el)); ask.hidden = false;
  }

  // ---------- quiet screens ----------
  // lines: strings or nodes. A function in opt.live redraws a part when others act.
  const quiet = (head, lines, kind, opt = {}) => (v) => {
    const wait = opt.wait && waitingFor();
    put(main, title(head, opt), lines.map((l) => (typeof l === 'string' ? say(l) : l)), opt.art ? opt.art(v) : picture(kind, opt.seat), wait, opt.foot);
    return { cave: 'idle', update: (n) => { if (wait) wait.fill(n); } };
  };
  const scene = (id) => () => h('div.pic', onStone(h('div.framed', A.disasterPicture(id)), 'sand', 23));
  const marksRow = (marks) => marks.length > 0 && h('div.marks.later', marks.map((m) => h('span.mark', { class: m.blocked ? 'blocked' : '' }, A.icon(m.blocked ? 'cloak' : m.id, { size: 26 }), h('small', m.blocked ? `${m.name} blocked` : m.name))));

  function opening(v) { // the start of a chapter
    const first = v.chapter === 1, row = (pic, name, text) => h('div.gift', pic, h('p', h('b', name), text));
    const has = [v.cloak.state !== 'spent' && row(A.cloakToken({ size: 58 }), 'Cloak', first ? 'Blocks the next disaster for somebody else’s stone. Once per game.' : 'Still yours. Blocks the next disaster for somebody else’s stone.'),
      v.memory && row(A.memoryToken({ size: 58 }), 'Memory', first ? 'Brings back one lost line of your own stone. Once per game.' : 'Still yours. Brings back one lost line of your own stone.')].filter(Boolean);
    put(main, title('Look at the table', { size: 30 }), say('Two disasters are coming for your drawing. Plan around them.'), picture('look'), has.length > 0 && h('div.gifts', first && h('p.say', 'You carry two gifts:'), has));
    return { cave: 'idle', update() {} };
  }

  // ---------- carving ----------
  function carving(v) {
    const c = v.carve, key = 'ttw-pad-' + c.copyKey, kept = store.get(key); store.tidy(key);
    let strokes = c.strokes, rev = c.revision, seen = c.strokes.length > 0, flight = null, spare = null, live = null, finger = null, frame = 0;
    if (kept && Array.isArray(kept.strokes)) { seen = seen || !!kept.seen; if (kept.rev > rev) { strokes = kept.strokes; rev = kept.rev; } }
    const keep = () => store.set(key, { rev, strokes, seen });

    const hint = h('p.say.hint'), left = h('small'), pips = h('span.pips', { 'aria-hidden': 'true' }, Array.from({ length: c.maxStrokes }, () => h('i')));
    const canvas = h('canvas'), stone = h('div.pad', A.slab({ variant: you }), canvas, h('p.over', h('b', 'This stone is yours.'), 'First, hold the big button below to see your secret word.', h('svg', { viewBox: '0 0 40 30', width: 44, height: 33 }, h('path', { d: 'M6 7L20 21L34 7', fill: 'none', stroke: '#6B2E10', 'stroke-width': 6, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' })))), room = h('div.room', stone);
    const undo = button('Undo', { icon: 'undo', cls: 'tool', onclick: () => { if (spare) { strokes = spare; spare = null; } else strokes = strokes.slice(0, -1); changed(); } });
    const again = button('Start again', { icon: 'restart', cls: 'tool', seed: 6, onclick: () => { spare = strokes; strokes = []; changed(); } });
    const done = button('Hand it in', { tone: 'gold', cls: 'finish', seed: 9, onclick: () => { if (tooSmall(strokes)) return toast(TOO_SMALL); confirm('Hand it in?', 'No more changes after this.', 'Yes, it is art', 'Not yet', finish); } });
    put(main, h('div.carve-top', title('Draw your word', { size: 23 }), h('div.lines', pips, left)), h('div.dooms', v.disasters.map((d) => h('span', A.icon(d.id, { size: 26 }), h('span', h('b', d.name), h('small', d.short))))), hint, room, h('div.tools', undo.el, again.el));

    async function finish() { if (flight) await flight; return { type: 'finishCarving', chapter: view.chapter, revision: rev, strokes }; }
    function push() { // one message at a time, always the newest carving
      if (flight || gone || info.paused) return;
      const sent = rev; flight = api.act({ type: 'saveStrokes', chapter: view.chapter, revision: rev, strokes }).then((r) => { flight = null; if (!(r && r.error) && rev > sent && cur.key.startsWith('carve-')) push(); });
    }
    function changed() { rev++; keep(); push(); tell(); paintPad(); }
    function tell() {
      const n = c.maxStrokes - strokes.length; [...pips.children].forEach((p, i) => p.classList.toggle('used', i < strokes.length));
      left.textContent = n === 0 ? 'No lines left' : n === 1 ? '1 line left' : `${n} lines left`;
      undo.on(strokes.length || spare); undo.label(spare && !strokes.length ? 'Bring it back' : 'Undo'); again.on(strokes.length); done.on(strokes.length);
      page.classList.toggle('is-first', !seen);
      const s = view.carve ? view.carve.stage : 'clock'; hint.classList.toggle('hot', s !== 'clock');
      hint.textContent = s === 'waiting' ? `Add a little more, or we lose ${c.cost} flames.` : s === 'grace' ? 'Last touches, please.' : 'Tilt your phone. No letters, numbers or signals.';
    }

    // The groove is cut in three passes, like every carving in the game
    let k = 1;
    const trace = (g, s) => {
      g.beginPath(); g.moveTo(s[0], s[1]);
      if (s.length < 4) g.lineTo(s[0] + 0.1, s[1]);
      else { for (let i = 2; i < s.length - 2; i += 2) g.quadraticCurveTo(s[i], s[i + 1], (s[i] + s[i + 2]) / 2, (s[i + 1] + s[i + 3]) / 2); g.lineTo(s[s.length - 2], s[s.length - 1]); }
      g.stroke();
    };
    function paintPad() {
      if (frame) return; frame = requestAnimationFrame(() => {
        frame = 0; const g = canvas.getContext('2d'), w = 18; g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, canvas.width, canvas.height); g.lineCap = g.lineJoin = 'round';
        const all = live ? [...strokes, live.xy] : strokes;
        for (const s of all) for (const [d, col] of [[4.5, '#EBD9B8'], [-3, '#2E1F15'], [0, '#4A3626']]) { g.setTransform(k, 0, 0, k, (90 + d) * k, (90 + d) * k); g.strokeStyle = col; g.lineWidth = w; trace(g, s); }
      });
    }
    room.onsize = () => {
      const w = Math.floor(Math.min(room.clientWidth + 22, (room.clientHeight + 14) * 1180 / 1230)), ht = Math.floor(w * 1230 / 1180), dpr = Math.min(3, window.devicePixelRatio || 1); if (w < 60) return;
      Object.assign(stone.style, { width: w + 'px', height: ht + 'px' }); canvas.width = w * dpr; canvas.height = ht * dpr; k = w * dpr / 1180; paintPad();
    };
    sizes.observe(room); room.onsize();

    const spot = (e) => { const b = canvas.getBoundingClientRect(), u = 1180 / b.width, c2 = (n) => r1(Math.max(0, Math.min(1000, n))); return [c2((e.clientX - b.left) * u - 90), c2((e.clientY - b.top) * u - 90)]; };
    function stop() { // the finger lifted, slipped away or the stroke reached its length
      if (!live) return; const s = live.xy; live = null; spare = null;
      strokes = [...strokes, s.length < 6 && lengthOf(s) < 6 ? s.slice(0, 2) : s]; changed();
    }
    canvas.addEventListener('pointerdown', (e) => {
      e.preventDefault(); if (finger != null || !seen || holding || !canvas.clientWidth || (e.pointerType === 'mouse' && e.button)) return;
      if (info.paused) return toast('The game is paused.');
      if (strokes.length >= c.maxStrokes) return toast('That was your last line. Undo one to change it.');
      finger = e.pointerId; try { canvas.setPointerCapture(finger); } catch {}
      live = { xy: spot(e), len: 0 }; paintPad();
    });
    canvas.addEventListener('pointermove', (e) => {
      if (e.pointerId !== finger || !live) return; e.preventDefault();
      const many = e.getCoalescedEvents ? e.getCoalescedEvents() : [];
      for (const q of many.length ? many : [e]) {
        const [x, y] = spot(q), s = live.xy, px = s[s.length - 2], py = s[s.length - 1], d = Math.hypot(x - px, y - py); if (d < 3) continue;
        const rest = c.maxStrokeLength - 2 - live.len;
        if (d >= rest) { const t = Math.max(0, rest / d); s.push(r1(px + (x - px) * t), r1(py + (y - py) * t)); stop(); toast('The chisel needs a rest.'); return; }
        s.push(x, y); live.len += d;
      }
      paintPad();
    });
    const lift = (e) => { if (e.pointerId !== finger) return; finger = null; stop(); };
    for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) canvas.addEventListener(n, lift);
    for (const n of ['touchstart', 'touchmove']) canvas.addEventListener(n, calm, { passive: false });

    tell();
    return {
      cave: 'carve', side: done.el, away() { finger = null; stop(); },
      seen() { if (seen) return; seen = true; keep(); tell(); },
      update(n) {
        if (n.carve.revision > rev) { rev = n.carve.revision; strokes = n.carve.strokes; spare = null; keep(); paintPad(); } else if (n.carve.revision < rev) push();
        tell();
      },
      close() { page.classList.remove('is-first'); if (frame) cancelAnimationFrame(frame); },
    };
  }

  // ---------- voting for a stone ----------
  const covered = (seat) => A.cloth(P(seat));
  const stoneName = (seat) => (seat === you ? 'My stone' : `${nameOf(seat)}’s stone`);
  function choose(v) {
    const c = v.choose, d = draft(`choose-${v.chapter}-${c.stones.join('')}`), next = v.preview ? v.preview.next : null; if (d.cloak === undefined) d.cloak = null;
    const storm = v.disasters[v.disasters.length - 1] || next, has = c.cloakStones.length > 0, lastCloak = v.chapter > 1 && c.stones.length === 2, late = h('p.say.wait');
    const cards = c.stones.map((s, i) => { const b = onStone(h('button.pick-stone', { type: 'button', 'aria-pressed': 'false', onclick: () => { d.stone = s; tell(); } }, h('span.cloth', covered(s)), h('span.txt', h('b', { class: s !== you && nameOf(s).length > 8 ? 'long' : '' }, s === you ? 'My stone' : nameOf(s))), h('span.tick', A.icon('tick', { size: 26 }))), 'sand', 20 + i); b.seat = s; return b; });
    const wrap = onStone(h('button.cloak-row', { type: 'button', onclick: openCloak }, A.cloakToken({ size: 40 }), h('span.txt', h('b'), h('small'))), 'dark', 15), [line, small] = wrap.querySelector('.txt').children;
    const lock = button('Lock it in', { tone: 'gold', icon: 'hand', onclick: async () => { if (await send(lock, { type: 'choose', stone: d.stone, cloak: d.cloak })) { d.edit = false; if (!gone) draw(); } } });
    put(main, title('Which stone now?'), h('p.say', 'We uncover one now and guess it. The others face ', h('b.storm', A.icon(storm.id, { size: 22 }), storm.name), '.'), h('div.stones', { class: 'n' + c.stones.length }, cards), has && wrap, late, lock.el);
    function openCloak() { // a question of its own, so the vote stays simple
      const go = (s) => () => { d.cloak = s; ask.hidden = true; ask.replaceChildren(); tell(); };
      put(ask, h('div.ask-in', title('Use my Cloak?'), say(`It blocks ${storm.name} for one other stone. ${lastCloak ? 'After this vote it is useless.' : 'You have one for the whole game.'}`), c.cloakStones.map((s, i) => { const b = button(nameOf(s), { onclick: go(s), seed: 30 + i, tone: d.cloak === s ? 'warm' : 'sand' }); b.el.querySelector('.ico').hidden = false; b.el.querySelector('.ico').append(token(P(s), 24)); return b.el; }), button(lastCloak ? 'No Cloak' : 'Keep it for later', { onclick: go(null), seed: 29, tone: d.cloak == null ? 'warm' : 'sand' }).el));
      ask.hidden = false;
    }
    function tell() {
      for (const b of cards) { const on = b.seat === d.stone; b.setAttribute('aria-pressed', on); tone(b, on ? 'warm' : 'sand'); }
      line.textContent = d.cloak == null ? 'Use my Cloak?' : `My Cloak goes to ${nameOf(d.cloak)}`;
      small.textContent = d.cloak == null ? (lastCloak ? 'Last chance to shield a stone' : 'Shields one other stone, once') : d.cloak === d.stone ? 'If that stone is read, it comes back to you' : 'Tap to change'; tone(wrap, d.cloak == null ? 'dark' : 'warm');
      lock.on(d.stone != null); lock.label(d.stone == null ? 'Pick a stone first' : 'Lock it in');
    }
    tell();
    return { cave: 'dim', update(n) { late.textContent = d.edit ? 'Your first choice stands until you lock again.' : nudge(n); } };
  }
  function chosen(v) {
    const c = v.choose, wait = waitingFor(), change = button('Change my mind', { icon: 'undo', onclick: () => { Object.assign(draft(`choose-${v.chapter}-${c.stones.join('')}`), { stone: c.mine.stone, cloak: c.mine.cloak, edit: true }); draw(); } });
    put(main, title('Locked'), say('You want to read ', h('b', c.mine.stone === you ? 'your own stone' : stoneName(c.mine.stone)), ' now.'), h('div.pic', covered(c.mine.stone)),
      c.mine.cloak != null && h('p.say', h('b', 'Your Cloak'), ` waits on ${nameOf(c.mine.cloak)}’s stone. Say nothing.`), wait, change.el);
    return { cave: 'dim', update: (n) => wait.fill(n) };
  }

  // ---------- guessing ----------
  const readKey = (v) => `read-${v.chapter}-${v.reading ? v.reading.carver : ''}`;
  function guess(v) {
    const first = v.phase === 'firstGuess', d = draft(readKey(v)), slot = first ? 'first' : 'vote', r = v.reading, owner = nameOf(r.carver), sub = h('p.say'), late = h('p.say.wait'), head = h('div');
    const cells = r.words.map((w, i) => {
      const b = onStone(h('button.word', { type: 'button', class: w.crossed ? 'crossed' : '', disabled: w.crossed, 'aria-pressed': 'false', onclick: () => {
        if (w.own) { b.classList.remove('no'); void b.offsetWidth; b.classList.add('no'); return toast('Not that one. You know why.'); }
        d[slot] = w.word; tell(view);
      } }, h('span.txt', h('b', w.word), !first && r.firstGuess === w.word && h('small', 'my first guess')), w.crossed && h('svg', { class: 'strike', viewBox: '0 0 100 20', preserveAspectRatio: 'none', 'aria-hidden': 'true' }, h('path', { d: 'M3 13C28 4 60 17 97 6', fill: 'none', stroke: '#D9713A', 'stroke-width': 3, 'vector-effect': 'non-scaling-stroke', 'stroke-linecap': 'round' })), h('span.tick', A.icon('tick', { size: 20 }))), w.crossed ? 'dark' : 'sand', 40 + i);
      b.word = w.word; b.dead = w.crossed; return b;
    });
    const lock = button('', { tone: 'gold', icon: 'hand', onclick: async () => { if (await send(lock, { type: first ? 'firstGuess' : 'finalVote', word: d[slot] })) { d.edit = false; if (!gone) draw(); } } });
    let shown = '';
    put(main, head, sub, h('div.words', cells), late, lock.el);
    function tell(n) {
      const q = n.reading, open = first || q.canVote, t = first ? 'What is it?' : open ? 'Your final answer?' : 'Now talk!';
      if (t !== shown) { shown = t; put(head, title(t, { size: 25 })); }
      put(sub, first ? ['Look up at ', who(r.carver), '’s stone. ', h('b', 'No talking yet.')] : open ? ['Never say your own word, not even to rule it out. ', h('b', n.final ? 'The last stone counts double.' : 'Torn between two? Split your answers.')] : [who(r.carver), ' may bring back one lost line. ', h('b', 'Never say your own word,'), ' not even to rule it out.']);
      for (const b of cells) if (!b.dead) { const on = b.word === d[slot]; b.setAttribute('aria-pressed', on); tone(b, on ? 'warm' : 'sand'); }
      late.textContent = d.edit ? 'Your first answer stands until you lock again.' : open ? nudge(n) : '';
      lock.on(open && d[slot]); lock.label(!open ? `Waiting for ${owner}` : !d[slot] ? 'Pick a word first' : first ? 'Lock my guess' : 'Lock my answer'); lock.under(first && d[slot] ? 'You cannot change this one' : '');
    }
    return { cave: 'dim', update: tell };
  }
  const tablet = (word) => onStone(h('div.my-word', h('span.txt', h('span.the-word', { 'aria-label': word }, A.carvedText(word, { size: 32, tone: 'groove', weight: 1.1 })))), 'warm', 12);
  function guessed(v) {
    const r = v.reading, first = v.phase === 'firstGuess', wait = waitingFor(), d = draft(readKey(v));
    const change = !first && button('Change my mind', { icon: 'undo', onclick: () => { d.vote = r.vote; d.edit = true; draw(); } });
    put(main, title(first ? 'Locked. Not a word.' : 'Sealed. Look innocent.'), say(first ? 'Your first guess:' : 'Your final answer:'), tablet(first ? r.firstGuess : r.vote), picture(first ? 'hush' : 'sealed'), wait, change && change.el);
    return { cave: 'dim', update: (n) => wait.fill(n) };
  }

  // ---------- being read ----------
  function memory(v) {
    const d = draft(readKey(v)), all = v.carver.options, lost = all.filter((o) => o.missing > 0); if (d.line == null && lost.length) d.line = lost.reduce((a, b) => (b.missing > a.missing ? b : a)).stroke;
    const cells = all.map((o, i) => { const b = onStone(h('button.line', { type: 'button', disabled: !o.missing, 'aria-pressed': 'false', 'aria-label': `Line ${o.stroke + 1}`, onclick: () => { d.line = o.stroke; tell(); } }, h('span.txt', A.carvedText(String(o.stroke + 1), { size: 24, tone: o.missing ? 'groove' : 'ash' }), h('small', o.missing ? `${o.missing}% gone` : 'still there'))), o.missing ? 'sand' : 'dark', 50 + i); b.line = o.stroke; b.dead = !o.missing; return b; });
    const use = button('', { tone: 'gold', icon: 'memory', onclick: () => confirm(`Bring back line ${d.line + 1}?`, 'This uses your only Memory. The line returns where the ruin now has it.', 'Yes, bring it back', 'Not yet', () => ({ type: 'memory', stroke: d.line })) });
    const leave = button(v.chapter > 1 ? 'No, leave it lost' : 'Keep it for later', { seed: 6, onclick: () => send(leave, { type: 'memory', stroke: null }) });
    put(main, title('Bring back a line?', { size: 27 }), say(v.chapter > 1 ? 'Last chance: this is your final stone. Keep a straight face.' : 'Once in the whole game. Everyone is waiting for you, so keep a straight face.'), h('div.line-grid', cells), h('p.say.tip', 'Pick a line, then hold the button below to see it.'), use.el, leave.el);
    function tell() { for (const b of cells) if (!b.dead) { const on = b.line === d.line; b.setAttribute('aria-pressed', on); tone(b, on ? 'warm' : 'sand'); } use.label(`Bring back line ${d.line + 1}`); drawDock(view); }
    tell(); return { cave: 'dim', update() {} };
  }

  // ---------- the end ----------
  function gallery(v) {
    const g = v.gallery, count = h('p.say.wait'), b = !g.ready && button('Next, please', { tone: 'gold', icon: 'museum', onclick: () => send(b, { type: 'ready' }) });
    put(main, title(g.ready ? 'Ready' : 'Look at the table'), say(g.ready ? 'Waiting for the others to stop laughing.' : 'What we carved, and what was left of it. Seen enough?'), picture('museum'), count, b && b.el);
    return { cave: 'idle', update(n) { count.textContent = n.gallery.readyCount ? `${n.gallery.readyCount} of 4 have seen enough.` : ''; } };
  }
  function prizes(v) {
    const e = v.end;
    put(main, title(e.rank, { size: 32, tone: e.win ? 'flame' : 'ash' }), say(e.win ? `Together you kept ${e.flames === 1 ? 'one flame' : `${e.flames} flames`} alive.` : 'The fire is out. The pictures were lovely, apparently.'),
      h('div.medals', (e.awards || []).map((a) => h('div.medal', A.award(a.key, { size: 104 }), h('p', h('small', 'You are our'), h('b', a.title), h('small', a.detail))))),
      h('div.mine', (e.stones || []).map((s) => h('figure', s.original ? h('div.slab', A.slab({ variant: you, strokes: s.original })) : picture('museum'), h('figcaption', h('b', s.word), h('small', s.original ? s.label : 'Never finished'))))), h('p.say', 'Look up. The table has everybody’s prizes.'));
    main.classList.add('scrolls'); return { cave: 'idle', update() {}, close() { main.classList.remove('scrolls'); main.scrollTop = 0; } };
  }

  // ---------- which screen now ----------
  function pick(v) {
    const p = v.phase, s = v.stone.status, out = s === 'lost' ? 'Your stone was never finished, but we still need your eyes.' : 'Your stone is safe in the museum.', hit = v.stone.marks[v.stone.marks.length - 1], name = (d) => (d ? d.name : 'the disaster');
    if (p === 'chapterOpen') return ['open-' + v.chapter, opening];
    if (p === 'carve') return v.carve.done ? ['carved-' + v.chapter + s, quiet(s === 'lost' ? 'Never finished' : 'Carved', [s === 'lost' ? 'There was not enough on the stone. You can still help read the others.' : 'It is out of your hands now.'], s === 'lost' ? 'look' : 'carved', { wait: true, foot: h('p.say', 'No peeking at the neighbours.') })] : ['carve-' + v.carve.copyKey, carving];
    if (p === 'grid') return ['grid', quiet('Look at the table', ['Twelve words, four stones.', s === 'covered' ? 'One word is yours. Never say it aloud, not even to rule it out.' : out], 'look')];
    if (p === 'strike') {
      if (s !== 'covered') return ['strike-out' + s, quiet('Look at the table', [out], s === 'read' ? 'museum' : 'look')];
      const after = hit && hit.blocked ? [h('p.say.later', 'Not a scratch. ', people(hit.cloakers), hit.cloakers.length > 1 ? ' put their Cloaks on your stone.' : ' put a Cloak on your stone.')] : [h('p.say.later', h('b', 'Ouch.'), ' Hold the button below to see the damage.')];
      return ['strike-' + v.stone.marks.length, quiet(`${name(hit)} strikes!`, [h('b.shh', 'Look at the table.'), ...after], hit && hit.blocked ? 'cloak' : 'look', { foot: marksRow(v.stone.marks), art: scene(hit.id) })];
    }
    if (p === 'warn') {
      const next = v.disasters[v.disasters.length - 1];
      return ['warn-' + next.id, quiet(`Next: ${next.name}`, [next.text, s === 'covered' ? 'One stone will be read before it hits. Hold the button below to see what it would do to yours.' : out], 'look', { art: scene(next.id) })];
    }
    if (p === 'plead') {
      const q = v.plead, i = q.order.indexOf(you) - q.order.indexOf(q.speaker);
      if (q.yours) return ['beg', () => {
        const b = button('I have begged', { tone: 'gold', icon: 'beg', onclick: () => send(b, { type: 'begged' }) });
        put(main, title('Beg! One sentence.'), say('Out loud: how bad is the damage? ', h('b', 'No clues about the picture.')), picture('beg'), h('div.openers', h('small', 'Stuck? Say one of these:'), ['I can take it.', 'It will be ugly.', 'I am begging you.'].map((t) => h('q', t))), b.el);
        return { cave: 'dim', update() {} };
      }];
      return ['hear-' + q.speaker, quiet(`${nameOf(q.speaker)} is begging`, ['Look at them, not at your phone. Do you believe it?'], 'beg', { seat: q.speaker, foot: i === 1 ? h('p.say.next', h('b', 'You beg next.'), ' One sentence about the damage.') : i > 1 && h('p.say', `You beg after ${nameOf(q.order[q.order.indexOf(you) - 1])}.`) })];
    }
    if (p === 'choose') { const k = v.choose.stones.join(''), d = draft(`choose-${v.chapter}-${k}`); return v.choose.mine && !d.edit ? [`chosen-${k}-${v.choose.mine.stone}-${v.choose.mine.cloak}`, chosen] : ['choose-' + k, choose]; }
    if (p === 'opening') return ['opening', quiet('Look at the table', ['Which stone is it?', h('b.shh', 'No talking when the cloth comes off.'), v.cloak.returned && h('p.say.later', 'Your Cloak came back, unused.')].filter(Boolean), 'look')];
    const r = v.reading;
    if (r && r.role === 'carver') {
      if (p === 'compare' && v.carver.memory === 'thinking') return ['memory', memory];
      if (p === 'uncover' || p === 'firstGuess' || p === 'compare') { const m = p === 'compare' && v.carver.memory; return ['mute-' + (m || ''), quiet('Say nothing', [m === 'used' ? 'Your line is back, in gold. Now suffer in silence.' : m ? 'Now suffer in silence while they argue.' : 'Move nothing. They are reading your stone.'], 'hush')]; }
      return p === 'fire' ? ['fire', quiet('Look at the table', ['You may speak again.'], 'look')] : ['reveal', quiet('Look at the table', ['Keep that face a moment longer.'], 'look')];
    }
    if (p === 'uncover') return ['uncover', quiet('Shh. Look up.', ['Guess on your own first.', h('b.shh', 'No talking yet.')], 'hush')];
    if (p === 'firstGuess') return r.firstGuess ? ['guessed', guessed] : ['guess', guess];
    if (p === 'compare') return r.vote && !draft(readKey(v)).edit ? ['voted-' + r.vote, guessed] : ['vote', guess];
    if (p === 'reveal') return ['reveal', quiet('Look at the table', ['Time is running backwards.'], 'look')];
    if (p === 'fire') return ['fire', quiet('Look at the table', ['How is the fire?'], 'look')];
    if (p === 'gallery') return [`gallery-${v.gallery.page}-${v.gallery.ready}`, gallery];
    if (p === 'awards' && v.end) return ['awards', prizes];
    return ['end', quiet('Look at the table', ['Ten thousand winters have passed.'], 'look')];
  }

  let caveNow = '';
  function draw() {
    const v = view, [name, make] = pick(v), key = `${name}|${v.chapter}`;
    if (key !== cur.key) {
      if (cur.close) cur.close(); ask.hidden = true; ask.replaceChildren(); sizes.disconnect(); sizes.observe(hold);
      cur = { key }; main.dataset.screen = name.split('-')[0]; cur = Object.assign(make(v) || {}, { key }); main.classList.remove('is-new'); void main.offsetWidth; main.classList.add('is-new');
      if (cur.cave !== caveNow) { caveNow = cur.cave; cave.replaceChildren(A.phoneCave({ variant: caveNow, player: me })); }
    }
    if (cur.update) cur.update(v);
    drawDock(v); if (holding) show();
  }

  return {
    render(v, i) { view = v; info = i || {}; draw(); },
    destroy() {
      gone = true; if (cur.away) cur.away(); if (cur.close) cur.close(); for (const t of timers) clearTimeout(t); sizes.disconnect();
      removeEventListener('blur', away); removeEventListener('pagehide', away); document.removeEventListener('visibilitychange', unseen); root.removeEventListener('contextmenu', calm);
    },
  };
}
