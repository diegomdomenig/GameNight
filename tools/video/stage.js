// The film set. It shows the real pages of a game (table and phones), drawings and words, on a clock that make.js moves.
import { h, token, loadGame } from '/public/client.js';
const $ = (id) => document.getElementById(id), real = window.__real, NAMES = ['Ana', 'Ben', 'Cleo', 'Dov'];
const wait = (ms) => new Promise((ok) => setTimeout(ok, ms));
const nap = (ms) => new Promise((ok) => real.setTimeout(ok, ms));
let film = null, lesson = null, now = null, busy = [], A = null;
const shots = new Map(), items = new Map(), people = new Map(); let rings = [], order = [], listed = null;
const fail = (m) => console.error(`${now ? `Chapter "${now.chapter}", beat ${now.i + 1}` : 'Start'}: ${m}`);
const seatOf = (x) => (typeof x === 'string' && NAMES.includes(x) ? NAMES.indexOf(x) : x);

// ---------- the real screens ----------
function shot(who) {
  if (shots.has(who)) return shots.get(who);
  const phone = who !== 'table', w = phone ? 390 : 1440, ht = phone ? 844 : 900;
  const frame = h('iframe', { src: phone ? '/join?as=' + who : '/', width: w, height: ht, scrolling: 'no' }), clip = h('div.clip', frame);
  const el = h('div.shot', { class: phone ? 'phone' : 'table' }, clip, phone && h('div.owner', token(film.players[who], 26), `${NAMES[who]}’s phone`));
  $('screens').append(el); const s = { who, el, frame, w, h: ht, on: false, cam: null, snap: null }; shots.set(who, s);
  s.loaded = new Promise((ok) => { frame.onload = ok; }).then(async () => { for (let i = 0; i < 300 && !frame.contentWindow.__line; i++) await nap(10); frame.contentWindow.dispatchEvent(new Event('pointerdown')); });
  return s;
}
async function feed(s, label, o = {}) { await s.loaded; s.at = window.__clock.now; await s.frame.contentWindow.__clock.to(window.__clock.now);
  const snap = film.snaps[label]; if (!snap) return fail(`there is no snap "${label}"`);
  await s.loaded; const win = s.frame.contentWindow, m = film.meta, players = film.players.map((p) => ({ ...p, joined: true, bot: false, online: true, vote: null }));
  const names = Object.keys(film.snaps), from = names.indexOf(s.snap), to = names.indexOf(label), jump = o.fresh ?? (s.snap != null && (to < from || to > from + 1));
  if (jump) s.turn = (s.turn || 0) + 1; const page = `g${snap.game}.${s.turn || 0}`, session = { id: page, slug: m.slug, title: m.title, howToPlay: m.howToPlay, colors: m.colors, paused: false, over: snap.over, timer: snap.timer, players: film.players };
  win.__feed(s.who === 'table' ? { players, session, view: snap.table, events: snap.events, history: [], url: null, addresses: [] } : { players, you: s.who, session, view: snap.phones[s.who] });
  s.snap = label;
  const root = () => win.document.querySelector(`.game-${m.slug}`);
  for (let i = 0; i < 500; i++) { const r = root(); if (r && r.childElementCount && s.game === page) break; if (r && r.childElementCount && r !== s.root) { s.game = page; s.root = r; s.mounted = r.firstElementChild; await nap(40); break; } if (r && r.childElementCount && s.mounted && r.firstElementChild !== s.mounted) { s.game = page; s.mounted = r.firstElementChild; await nap(40); break; } await nap(10); }
  if (!root()) fail(`the ${s.who === 'table' ? 'table' : NAMES[s.who] + '’s phone'} did not open`);
  await pictures(win.document);
}
async function pictures(doc) { for (const i of doc.images) if (!i.complete) await Promise.race([new Promise((ok) => { i.onload = i.onerror = ok; }), nap(1500)]); }
function layout() {
  const on = [...order].filter((w) => shots.get(w).on), table = on.includes('table'), phones = on.filter((w) => w !== 'table'), n = phones.length;
  const top = 70, high = 880, put = (w, x, y, k) => { shots.get(w).el.style.transform = `translate(${x}px,${y}px) scale(${k})`; };
  const pk = table ? (n === 1 ? 1 : n === 2 ? 0.9 : 0.72) : 0.985, pw = 414 * pk, gap = table ? 22 : 56;
  if (table) { const room = 1920 - 60 - n * (pw + gap), k = Math.min(high / 900, room / 1440), w = 1440 * k, x = (1920 - w - n * (pw + gap)) / 2; put('table', x, top + (high - 900 * k) / 2, k); phones.forEach((p, i) => put(p, x + w + gap + i * (pw + gap), top + 18 + (high - 868 * pk) / 2 - 9, pk)); }
  else phones.forEach((p, i) => put(p, (1920 - n * pw - (n - 1) * gap) / 2 + i * (pw + gap), top + 18, pk));
}
function screen(who, label, o = {}) {
  who = seatOf(who); const s = shot(who), was = s.on; if (!order.includes(who)) order.push(who);
  busy.push((async () => { if (label) await feed(s, label, o);
    if (!was) { s.on = true; s.el.style.transition = 'none'; s.el.classList.remove('gone'); layout(); s.el.getBoundingClientRect(); s.el.style.transition = ''; s.el.classList.add('on'); layout(); } })());
  s.el.style.opacity = ''; s.el.classList.toggle('dim', !!o.dim);
}
function hide(...list) { for (const w of list.length ? list.map(seatOf) : [...shots.keys()]) { const s = shots.get(w); if (s && s.on) { s.on = false; s.el.classList.remove('on'); s.el.classList.add('gone'); s.frame.style.transform = ''; s.cam = null; } } order = order.filter((w) => shots.get(w).on); layout(); }

// ---------- finding things on them ----------
// 'text=Done talking' finds the smallest visible thing with these words; anything else is a CSS selector. {n: 2} takes the third match
const seen = (e) => { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0; };
function find(who, what, n = 0, quiet) {
  const s = shots.get(seatOf(who)); if (!s) { fail(`the screen ${who} is not shown yet`); return null; }
  const doc = s.frame.contentDocument, clean = (x) => x.replace(/\s+/g, ' ').trim().toLowerCase(); let list;
  if (what.startsWith('text=')) { const t = clean(what.slice(5)), all = [...doc.querySelectorAll('body *')].filter((e) => !/^(STYLE|SCRIPT|TITLE)$/i.test(e.tagName) && clean(e.textContent).includes(t) && seen(e)); list = all.filter((e) => !all.some((o) => o !== e && e.contains(o))); const exact = list.filter((e) => clean(e.textContent) === t); if (exact.length) list = exact; }
  else list = [...doc.querySelectorAll(what)].filter(seen);
  if (!list[n]) { if (!quiet) fail(`"${what}"${n ? ` number ${n + 1}` : ''} was not found on ${who === 'table' ? 'the table' : NAMES[seatOf(who)] + '’s phone'} (snap ${s.snap})`); return null; }
  return { s, el: list[n] };
}
const place = (s, r) => { const f = s.frame.getBoundingClientRect(), k = f.width / s.w; return { x: f.x + r.x * k, y: f.y + r.y * k, w: r.width * k, h: r.height * k }; };
const boxOf = (hit) => { if (hit.rect) return place(hit.s, { x: hit.rect.x, y: hit.rect.y, width: hit.rect.w, height: hit.rect.h }); const e = hit.el; if (!e.isConnected || !seen(e)) return null; return place(hit.s, e.getBoundingClientRect()); };
const aim = (who, what, o) => (typeof what === 'string' ? find(who, what, o.n) : { s: shots.get(seatOf(who)), rect: what });

const s = {
  h, token, names: NAMES, wait, get A() { return A; }, get players() { return film.players; }, get snaps() { return film.snaps; },
  // Screens
  table(label, o) { screen('table', label, o); }, phone(seat, label, o) { screen(seat, label, o); }, hide,
  only(...who) { const keep = who.map(seatOf); hide(...[...shots.keys()].filter((w) => !keep.includes(w))); },
  // The camera on one screen: look('table', '.plaque', {zoom: 2}); look('table') goes back to the whole screen
  look(who, what, o = {}) { who = seatOf(who); const sh = shots.get(who); if (!sh) return fail(`the screen ${who} is not shown yet`); busy.push((async () => { await Promise.resolve();
    if (!what) { sh.frame.style.transform = ''; return; }
    const t = aim(who, what, o); if (!t) return; let r; const old = sh.frame.style.transform, tr = sh.frame.style.transition;
    if (t.rect) r = { x: t.rect.x, y: t.rect.y, w: t.rect.w, h: t.rect.h }; else { const b = t.el.getBoundingClientRect(); r = { x: b.x, y: b.y, w: b.width, h: b.height }; }
    const z = o.zoom || Math.min(3.2, 0.8 * Math.min(sh.w / r.w, sh.h / r.h)), x = Math.min(0, Math.max(sh.w - sh.w * z, sh.w / 2 - (r.x + r.w / 2) * z)), y = Math.min(0, Math.max(sh.h - sh.h * z, sh.h / 2 - (r.y + r.h / 2) * z));
    sh.frame.style.transform = `translate(${x}px,${y}px) scale(${Math.max(1, z)})`; })()); },
  // A ring around something, with an optional label. It goes away with the beat unless {stay:true}. {spot:true} darkens the rest
  ring(who, what, label, o = {}) { if (label && typeof label === 'object') { o = label; label = null; } const go = () => { const t = aim(who, what, o); if (!t) return; const el = h('div.ring', { class: (o.spot ? 'spot ' : '') + (o.up ? 'up' : '') }, label && h('span', label)); $('over').append(el); rings.push({ el, t, who, what, n: o.n, pad: o.pad ?? 8, stay: o.stay }); follow(); }; busy.push(Promise.all(busy.slice()).then(go)); },
  // A finger taps a real button; the page reacts as it does in the game. await it before the next tap
  async tap(who, what, o = {}) { const p = Promise.all(busy.slice()).then(() => aim(who, what, o)); busy.push(p); const t = await p; if (!t) return; const b = boxOf(t); if (!b) return; const f = finger(), x = b.x + b.w * (o.fx ?? 0.5), y = b.y + b.h * (o.fy ?? 0.55);
    f.style.opacity = 1; f.style.transform = `translate(${x - 42}px,${y - 6}px) rotate(-12deg)`; await wait(o.travel ?? 560);
    const rip = h('i', { style: { left: x + 'px', top: y + 'px' } }); $('hand').append(rip); f.style.transform = `translate(${x - 42}px,${y - 6}px) rotate(-12deg) scale(.9)`;
    const e = t.el.closest('button,[data-tap],input,label') || t.el, win = t.s.frame.contentWindow, ev = (n) => e.dispatchEvent(new win.PointerEvent(n, { bubbles: true, cancelable: true, pointerId: 1, isPrimary: true, button: 0, pointerType: 'touch' }));
    if (e.disabled) fail(`the button "${what}" cannot be tapped now`);
    ev('pointerdown'); if (o.hold) { await wait(o.hold); } ev('pointerup'); if (!o.hold || o.click) e.click ? e.click() : e.dispatchEvent(new win.MouseEvent('click', { bubbles: true }));
    await wait(140); f.style.transform = `translate(${x - 42}px,${y - 6}px) rotate(-12deg)`; setTimeout(() => rip.remove(), 600); clearTimeout(finger.t); finger.t = setTimeout(() => { f.style.opacity = 0; }, 900); await wait(o.after ?? 160); },
  // Runs your own code on a real page, for a slider or something else that tap cannot do
  page(who, fn) { const sh = shots.get(seatOf(who)); busy.push(Promise.all(busy.slice()).then(() => fn(sh.frame.contentWindow, sh.frame.contentDocument))); },
  // Drawings on the background (or in front of the screens with {over:true}). x and y are the centre, in a 1920 x 1080 picture; the free part is y 70 to 950
  put(id, el, o = {}) { s.drop(id, true); if (typeof el === 'string') el = h('div.label', el); const box = h('div.item', { style: { width: o.w ? o.w + 'px' : 'auto', zIndex: o.z || 1 } }, h('div.in', { class: o.from || 'pop' }, el)); ($(o.over || shotsOn() ? 'over' : 'art')).append(box); const it = { box, x: o.x ?? 960, y: o.y ?? 500, scale: o.scale ?? 1, rotate: o.rotate ?? 0, opacity: 1 }; items.set(id, it); set(it); return el; },
  move(id, o = {}) { const it = items.get(id); if (!it) return fail(`nothing is called "${id}"`); it.box.style.transition = `transform ${o.ms ?? 700}ms ${o.ease || 'cubic-bezier(.4,0,.2,1)'}, opacity ${o.ms ?? 700}ms`; it.box.getBoundingClientRect(); Object.assign(it, Object.fromEntries(['x', 'y', 'scale', 'rotate', 'opacity'].filter((k) => o[k] != null).map((k) => [k, o[k]]))); set(it); },
  drop(id, now_) { const it = items.get(id); if (!it) return; items.delete(id); if (now_) return it.box.remove(); it.box.style.transition = 'opacity .3s'; it.box.getBoundingClientRect(); it.box.classList.add('out'); it.box.style.opacity = 0; setTimeout(() => it.box.remove(), 320); },
  svg(markup, viewBox) { const e = h('svg', { viewBox }); e.innerHTML = markup; return e; },
  cover(o = {}) { return s.put('cover', h('img', { src: `/games/${film.meta.slug}/cover.svg`, style: { borderRadius: '14px', boxShadow: '-14px 18px 0 rgba(0,0,0,.35), 0 30px 60px rgba(0,0,0,.45)' } }), { x: 960, y: 500, w: 620, from: 'drop', ...o }); },
  // The four people. Whoever speaks gets a bubble. {seats:[0,2]} shows only some, {y} moves the row
  people(o = {}) { const seats = (o.seats || [0, 1, 2, 3]).map(seatOf); for (const [k, p] of [...people]) if (!seats.includes(k)) { p.el.remove(); people.delete(k); }
    seats.forEach((i, n) => { const step = Math.min(440, 1640 / seats.length), x = (o.x ?? 960) + (n - (seats.length - 1) / 2) * (o.step || step), y = o.y ?? 520; let p = people.get(i);
      if (!p) { const face = lesson.avatar ? lesson.avatar(i, s) : meeple(film.players[i]); p = { el: h('div.person', h('div.face', face), h('b', token(film.players[i], 30), NAMES[i])) }; people.set(i, p); $(shotsOn() ? 'over' : 'art').append(p.el); }
      p.x = x; p.y = y; p.el.style.left = x - 160 + 'px'; p.el.style.top = y - 20 + 'px'; }); },
  nobody() { for (const p of people.values()) p.el.remove(); people.clear(); },
  // A sum in large figures: sum([{t: 3, by: 0}, '+', {t: 2, by: 'Ben'}, '=', {t: 5}, {t: 'It holds', good: true}], {at: 'center' | 'top' | 'bottom', step: 350})
  sum(parts, o = {}) { document.querySelectorAll('.sum').forEach((e) => e.remove()); const step = o.step ?? 380; $('over').append(h('div.sum', { class: o.at || 'bottom', style: o.y ? { top: o.y + 'px', bottom: 'auto' } : {} }, parts.map((p, i) => { const q = typeof p === 'object' ? p : { t: p, op: /^[+=×x−\-<>≤→]$/.test(String(p)) }, by = q.by != null ? seatOf(q.by) : null, txt = String(q.t);
    return h('div', { class: [q.op && 'op', q.good && 'good', q.bad && 'bad', txt.length > 3 && 'word'].filter(Boolean).join(' '), style: { animationDelay: i * step + 'ms' } }, h('b', txt), (q.note || by != null) && h('small', by != null && token(film.players[by], 24), q.note || NAMES[by])); }))); },
  big(text, small, o = {}) { document.querySelectorAll('.big').forEach((e) => e.remove()); if (text) $(shotsOn() ? 'over' : 'art').append(h('div.big', { style: { top: (o.y ?? 400) + 'px' } }, text, small && h('small', small))); },
  // Up to four large lines that stay. Call it again with one line more to add a line
  list(title, lines) { if (!listed || listed.title !== title) { if (listed) listed.el.remove(); listed = { title, n: 0, el: h('div.list', title && h('h2', title)) }; $('art').append(listed.el); } lines.slice(listed.n).forEach((t, i) => listed.el.append(h('div', { style: { animationDelay: i * 200 + 'ms' } }, h('i', String(listed.n + i + 1)), h('span', t)))); listed.n = lines.length; },
  sound(name) { cue(name); },
  clear() { document.querySelectorAll('.sum,.big,.list,.arrow').forEach((e) => e.remove()); listed = null; for (const id of [...items.keys()]) s.drop(id); s.nobody(); rings.forEach((r) => r.el.remove()); rings = []; },
};
const shotsOn = () => [...shots.values()].some((x) => x.on);
const set = (it) => { it.box.style.transform = `translate(${it.x}px,${it.y}px) translate(-50%,-50%) rotate(${it.rotate}deg) scale(${it.scale})`; it.box.style.opacity = it.opacity; };
// If a page draws its things anew (after a tap, say), the ring looks for the new one
function follow() { for (const r of rings) { let b = boxOf(r.t); if (!b && typeof r.what === 'string' && shots.get(seatOf(r.who)).on) { const t = find(r.who, r.what, r.n, true); if (t) { r.t = t; b = boxOf(t); } } r.el.style.display = b ? '' : 'none'; if (b) Object.assign(r.el.style, { left: b.x - r.pad + 'px', top: b.y - r.pad + 'px', width: b.w + 2 * r.pad + 'px', height: b.h + 2 * r.pad + 'px' }); } }
function finger() { let f = $('hand').querySelector('svg'); if (!f) { f = s.svg('<path d="M36 8c7 0 11 5 11 12v34c2-3 6-5 10-4s7 4 7 8c2-3 6-4 10-3s6 4 6 8c3-3 7-3 10-1s4 5 4 9v26c0 24-12 39-34 39-18 0-27-8-35-22L7 84c-3-6-2-11 3-14s10-1 14 4l1 1V20C25 13 29 8 36 8z" fill="#ffe3c9" stroke="#1d1210" stroke-width="6" stroke-linejoin="round"/>', '0 0 104 144'); f.style.transform = 'translate(1500px,1100px)'; $('hand').append(f); f.getBoundingClientRect(); } return f; }
function meeple(p) { return s.svg(`<path d="M50 6c13 0 21 9 21 21 0 6-2 10-5 14 16 5 30 12 30 22 0 7-8 9-20 8l8 33c1 5-1 8-6 8H60L50 92 40 112H22c-5 0-7-3-6-8l8-33C12 72 4 70 4 63c0-10 14-17 30-22-3-4-5-8-5-14C29 15 37 6 50 6z" fill="${p.color}" stroke="#1d1210" stroke-width="4" stroke-linejoin="round"/><path d="M36 20c3-6 8-9 14-9" stroke="#fff" stroke-opacity=".6" stroke-width="4" fill="none" stroke-linecap="round"/><circle cx="43" cy="27" r="2.6" fill="#1d1210"/><circle cx="57" cy="27" r="2.6" fill="#1d1210"/><path d="M44 34q6 5 12 0" stroke="#1d1210" stroke-width="2.6" fill="none" stroke-linecap="round"/>`, '0 0 100 116'); }

// ---------- sound of the set itself ----------
function cue(name) { const { ctx, bus } = window.__film, t = window.__clock.now / 1000; const tone = (f, d, at = 0, v = 0.16, type = 'triangle', to) => { const o = ctx.createOscillator(), g = ctx.createGain(); o.type = type; o.frequency.setValueAtTime(f, t + at); if (to) o.frequency.exponentialRampToValueAtTime(to, t + at + d); g.gain.setValueAtTime(0.0001, t + at); g.gain.exponentialRampToValueAtTime(v, t + at + 0.012); g.gain.exponentialRampToValueAtTime(0.0001, t + at + d); o.connect(g).connect(bus); o.start(t + at); o.stop(t + at + d + 0.02); };
  ({ card: () => { tone(294, 0.35); tone(440, 0.5, 0.11); }, good: () => [523, 659, 784].forEach((f, i) => tone(f, 0.22, i * 0.09)), bad: () => [330, 262, 196].forEach((f, i) => tone(f, 0.26, i * 0.13, 0.1)), pop: () => tone(520, 0.08, 0, 0.12), thud: () => tone(120, 0.25, 0, 0.35, 'sine', 45), end: () => [392, 523, 659, 784, 1047].forEach((f, i) => tone(f, 0.5, i * 0.12, 0.14)) }[name] || (() => fail(`no sound is called "${name}"`)))(); }

// ---------- words ----------
function caption(line) {
  if (line && line.more) return;
  const c = $('cap'); document.querySelectorAll('.bubble').forEach((e) => e.remove()); for (const p of people.values()) p.el.classList.remove('talks'); c.replaceChildren(); if (!line) return;
  const by = line.by ? seatOf(line.by) : null; if (by == null) return c.append(h('p', line.text));
  const p = people.get(by);
  if (p) { p.el.classList.add('talks'); const b = h('div.bubble', line.text); p.el.parentNode.append(b); const w = b.offsetWidth, left = Math.max(40, Math.min(1880 - w, p.x - w / 2)); b.style.left = left + 'px'; b.style.top = Math.max(72, p.y - 62 - b.offsetHeight) + 'px'; b.style.setProperty('--tail', p.x - left + 'px'); b.style.zIndex = 4; }
  else c.append(h('p.talk', { style: { '--who': film.players[by].color } }, token(film.players[by], 40), h('b', NAMES[by] + ':'), line.text));
}

// ---------- the film ----------
window.__setup = async (f, chapter) => { // one chapter at a time: each begins with an empty stage
  await window.__clock.to(f.chapters[chapter].start); const T0 = window.__clock.now, at_ = (fn, t) => setTimeout(fn, Math.max(1, t - T0));
  film = f; const m = f.meta; lesson = (await import(`/games/${m.slug}/lesson/lesson.js`)).default;
  window.__film.bus = window.__film.ctx.createGain(); window.__film.bus.gain.value = lesson.effects ?? 0.4; window.__film.bus.connect(window.__film.ctx.destination);
  const st = document.body.style; st.setProperty('--bg', m.colors.bg); st.setProperty('--ink', m.colors.ink); st.setProperty('--accent', m.colors.accent); for (const [k, v] of Object.entries(lesson.theme || {})) st.setProperty('--' + k, v);
  document.body.className = 'lesson-' + m.slug; try { A = await import(`/games/${m.slug}/art.js`); if (A.artCSS) document.head.append(h('style', A.artCSS)); } catch {}
  if (f.css) { const l = h('link', { rel: 'stylesheet', href: `/games/${m.slug}/lesson/lesson.css` }); document.head.append(l); await new Promise((ok) => { l.onload = l.onerror = ok; }); }
  if (lesson.backdrop) { const b = lesson.backdrop(s); b.setAttribute('preserveAspectRatio', 'xMidYMid slice'); $('bg').append(h('div.scene', b)); }
  shot('table'); for (let i = 0; i < 4; i++) shot(i); await Promise.all([...shots.values()].map((x) => x.loaded));
  $('dots').replaceChildren(...f.chapters.map(() => h('i')));
  const beats = lesson.chapters.flatMap((c) => c.beats);
  const begin = (n, last) => { const c = f.chapters[n]; if (!c) return; at_(() => { now = { i: f.beats.find((b) => b.chapterNo === n).i, chapter: c.title }; const open = () => { s.clear(); hide(); $('chapter').textContent = c.title; [...$('dots').children].forEach((d, i) => { d.className = i < n ? 'done' : i === n ? 'now' : ''; }); };
    if (!c.card) return open();
    const card = $('card'); card.replaceChildren(c.kicker ? h('small', c.kicker) : '', h('h1', c.title)); card.className = 'on'; if (last) return; cue('card'); setTimeout(open, 330); setTimeout(() => { card.className = 'off'; setTimeout(() => { card.className = ''; }, 330); }, c.card - 120); }, c.start + 1); };
  if (chapter > 0 && f.chapters[chapter].card) { $('chapter').textContent = f.chapters[chapter].title; }
  begin(chapter); begin(chapter + 1, true); // the next title already rises over the end of this chapter
  const mine = f.beats.filter((x) => x.chapterNo === chapter);
  for (const b of mine) {
    const src = beats[b.i];
    at_(() => { now = { ...b, chapter: f.chapters[b.chapterNo].title }; for (const r of rings.filter((x) => !x.stay)) r.el.remove(); rings = rings.filter((r) => r.stay); document.querySelectorAll('.sum').forEach((e) => { if (!src.keep) e.remove(); }); if (src.show) run(src.show); }, b.start + 1 - (b === mine[0] && f.chapters[chapter].card ? 400 : 0)); // the first picture is ready when the title card lifts
    for (const l of b.lines) { at_(() => caption({ by: b.by, text: b.by ? b.lines.map((x) => x.text).join(' ') : l.text, more: b.by && l !== b.lines[0] }), l.start + 2); if (l.last || !b.by) at_(() => caption(null), l.end + (l.last ? 260 : 30)); }
    for (const k of b.marks) at_(() => { const fn = src.on && src.on[k.name]; if (!fn) return fail(`the mark {${k.name}} has no action`); run(fn); }, k.t + 2);
  }
};
function run(fn) { try { const r = fn(s); if (r && r.catch) r.catch((e) => fail(e.stack || e.message)); } catch (e) { fail(e.stack || e.message); } }
// Moves everything to the time t. Says whether the picture may have changed
window.__to = async (t) => {
  let changed = await window.__clock.to(t);
  for (let i = 0; i < 40 && busy.length; i++) { const b = busy; busy = []; await Promise.all(b).catch((e) => fail(e.stack || e.message)); changed = true; }
  // Hidden screens only need to keep up roughly
  for (const x of shots.values()) { if (!x.on && t - (x.at || 0) < 2500) continue; x.at = t; if (await x.frame.contentWindow.__clock.to(t)) changed = changed || x.on; }
  if (rings.length) follow(); return changed;
};
