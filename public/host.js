import { h, token, post, listen, toast, sound, tone, noise, unlockAudio, isMuted, setMuted, clockText, loadGame } from './client.js';
const $ = (id) => document.getElementById(id);
const host = async (cmd, more) => { const r = await post('/api/host', { cmd, ...more }); if (r.error) toast(r.error); return r; };
window.gn = { get data() { return data; } }; // read by tools/play.js
let data = null, game = null, loading = null, clock = { left: 0, at: 0, running: false }, shownOver = null, lastTick = null;
addEventListener('pointerdown', unlockAudio); addEventListener('keydown', unlockAudio);

const and = (l) => l.length < 2 ? l.join('') : l.slice(0, -1).join(', ') + ' and ' + l[l.length - 1];
const cap = (s) => (s = String(s || '')) && s[0].toUpperCase() + s.slice(1);
// A player's shape as a painted wooden piece with an edge you could pick it up by
const SHAPE = { circle: 'M12 2a10 10 0 1 0 .01 0z', square: 'M3 3h18v18H3z', triangle: 'M12 2 23 21H1z', diamond: 'M12 1 23 12 12 23 1 12z' };
function piece(p, size) {
  const d = SHAPE[p.shape], path = (fill, move, more) => h('path', { d, fill, transform: move, 'stroke-linejoin': 'round', ...more });
  return h('svg.piece', { viewBox: '0 0 27 25', width: size, height: size, 'aria-hidden': 'true' },
    path('#2a0d0a', 'translate(3 1)', { stroke: '#2a0d0a', 'stroke-width': 1.6 }), path(p.color, 'translate(2.4 .8)'), path('rgba(40,5,0,.5)', 'translate(2.4 .8)'),
    path(p.color, null, { stroke: '#2a0d0a', 'stroke-width': 1 }), path('none', 'translate(1.9 1.9) scale(.84)', { stroke: 'rgba(255,255,255,.5)', 'stroke-width': 1.3 }));
}

// ---------- the shelf ----------
const unfinished = new Map(); // a game that is still being made has no details in the stream, so read what is already written
function allGames() {
  return data.games.map((g) => {
    if (g.ready) return g;
    if (!unfinished.has(g.slug)) { unfinished.set(g.slug, {}); fetch(`/games/${g.slug}/meta.json`).then((r) => r.json()).then((m) => { unfinished.set(g.slug, m); if (data && !data.session) shelf(); }).catch(() => {}); }
    const m = { ...unfinished.get(g.slug), ...g };
    return { ...m, title: m.title || cap(g.slug.replace(/-/g, ' ')) };
  }).sort((a, b) => (a.order || 99) - (b.order || 99));
}
const cube = (g, tag, props) => h('div.cube', { class: g.ready ? '' : 'parcel', style: g.ready ? { '--box': (g.colors && g.colors.bg) || '#555' } : {} }, h('i.t'), h('i.l'), h('i.r'),
  h(tag + '.front', props || {}, g.ready ? h('img', { src: `/games/${g.slug}/cover.svg`, alt: '', draggable: 'false' }) : [h('span', g.title), h('em', 'Still being made')]));
const PROPS = [ // things that live in a games cupboard, for places without a game
  '<svg viewBox="0 0 120 130"><path d="M22 74h50v52H22z" fill="#fff"/><path d="m72 74 14-9v52l-14 9z" fill="#c9bdb8"/><path d="m22 74 14-9h50l-14 9z" fill="#f3ebe8"/><g fill="#2a0d0a"><circle cx="34" cy="87" r="5"/><circle cx="60" cy="87" r="5"/><circle cx="47" cy="100" r="5"/><circle cx="34" cy="113" r="5"/><circle cx="60" cy="113" r="5"/></g><path d="M36 22h42v43H36z" fill="#d8402f"/><path d="m78 22 12-8v43l-12 8z" fill="#8f2116"/><path d="m36 22 12-8h42l-12 8z" fill="#f0705c"/><g fill="#fff"><circle cx="47" cy="33" r="4.4"/><circle cx="67" cy="54" r="4.4"/></g></svg>',
  '<svg viewBox="0 0 120 170"><path d="M36 22c0 40 18 48 18 63s-18 23-18 63h48c0-40-18-48-18-63s18-23 18-63z" fill="#fff" fill-opacity=".34" stroke="#fff" stroke-opacity=".75" stroke-width="2.5"/><path d="M42 46h36c-3 18-14 26-17 38v34c4 8 16 12 19 28H40c3-16 15-20 19-28V84c-3-12-14-20-17-38z" fill="#ffd27a"/><g fill="#8d4527" stroke="#2a0d0a" stroke-width="2"><path d="M22 8h76v14H22zM22 148h76v16H22z"/><path d="M26 22h7v126h-7zM87 22h7v126h-7z"/></g></svg>',
  '<svg viewBox="0 0 130 170"><g stroke="#2a0d0a" stroke-width="2"><path d="m42 88-9-66 6-14 9 12 8 68z" fill="#ffc928"/><path d="m58 88 2-74 6-12 6 12 2 74z" fill="#3fa9ff"/><path d="m76 88 14-60 9-11 4 14-13 58z" fill="#46c96b"/></g><path d="M28 80h76l-7 86H35z" fill="#fff"/><path d="M80 80h24l-7 86H78z" fill="#cbbdb7"/><path d="M29 98h73l-2 26H31z" fill="#c9382b"/></svg>'];
// The wood grain is a costly drawing, so turn it into a plain picture once
for (const name of ['--grain', '--grain-up']) {
  const img = new Image(), src = getComputedStyle(document.documentElement).getPropertyValue(name).trim().replace(/^url\("?|"?\)$/g, '');
  img.onload = () => { const c = h('canvas', { width: 800, height: 400 }); c.getContext('2d').drawImage(img, 0, 0, 800, 400); c.toBlob(async (b) => { if (!b) return; const url = URL.createObjectURL(b), ready = new Image(); ready.src = url; try { await ready.decode(); } catch { return; } document.documentElement.style.setProperty(name, `url(${url})`); }); };
  img.src = src;
}
let built = '', slots = new Map(), standing = new Map(), firstLook = true;

function buildCase(games, tip, played) {
  slots = new Map(); standing = new Map();
  const cols = Math.max(5, Math.ceil(games.length / 2)); $('boxes').style.setProperty('--cols', cols);
  const tier = (list, from) => {
    const row = h('div.row'), edge = h('div.edge');
    for (let i = 0; i < cols; i++) {
      const g = list[i];
      if (!g) { const p = PROPS[(from + i) % 7 === 5 ? 0 : (from + i) % 7 === 0 ? 1 : (from + i) % 7 === 2 ? 2 : 9], el = h('div.prop', h('i.glow'), p && h('i.ground')); if (p) el.insertAdjacentHTML('beforeend', p); row.append(el); edge.append(h('i')); continue; }
      const open = () => info(g), riders = h('div.riders'), c = cube(g, 'button', { 'aria-label': g.title + (g.ready ? '' : ', still being made') }); c.append(riders);
      const slot = h('div.slot', { class: g.ready ? '' : 'wait', onclick: open }, h('i.glow'), h('i.shade'), h('i.ground'), c);
      row.append(slot); slots.set(g.slug, { slot, riders });
      edge.append(h('div.label', { onclick: open, class: (g.ready ? '' : 'wait ') + (played.has(g.slug) ? 'played ' : '') + (tip && tip.slug === g.slug ? 'tip' : '') }, h('b', from + i + 1), h('span', g.title)));
    }
    return h('div.tier', h('div.wall'), h('div.side.l'), h('div.side.r'), !from && h('div.roof'), h('div.floor'), row, edge);
  };
  $('case').replaceChildren(tier(games.slice(0, cols), 0), tier(games.slice(cols), cols), ...(games.length ? [] : [h('p#none', 'The shelf is empty for now. Games appear here as soon as they are built.')]));
}
function shelf() {
  const { players, history, url } = data, games = allGames(), taken = players.filter((p) => p.joined || p.bot), empty = 4 - taken.length;
  $('qr').hidden = !url; if (url && $('qr').dataset.for !== url) { $('qr').dataset.for = url; $('qr').src = '/api/qr.svg?' + encodeURIComponent(url); }
  const settled = !empty; $('join').className = settled && url && innerHeight < 800 ? 'small' : '';
  $('how').textContent = !url ? 'No Wi-Fi found' : settled ? 'New phone? Scan this.' : 'Point your phone’s camera here, then tap the link';
  $('addr').replaceChildren(...(!url ? ['Connect this Mac to Wi-Fi, then reload this page.'] : settled ? [url.replace(/^http:\/\/|\/join$/g, '')] : ['The phone must be on the same Wi-Fi. You can also type', h('b', url.replace(/^http:\/\/|\/join$/g, '').replace('/join', ''), h('wbr'), '/join')]));
  $('seats').replaceChildren(...players.map((p) => h('div.seat', { class: p.joined || p.bot ? '' : 'empty' }, piece(p, 30),
    h('div.who', { class: p.name.length > 9 ? 'long' : '' }, p.joined || p.bot ? p.name : 'Empty', p.bot ? h('small', 'robot') : p.joined && !p.online && h('small', 'asleep')),
    p.joined ? h('button', { onclick: () => host('free', { seat: p.seat }) }, 'Free seat') : h('button', { onclick: () => host('bot', { seat: p.seat, on: !p.bot }) }, p.bot ? 'Remove' : 'Add robot'))));
  const wins = new Map(), played = new Set(history.map((g) => g.slug));
  for (const g of history) for (const s of g.result.winners || []) { const n = g.players[s]; wins.set(n, (wins.get(n) || 0) + 1); }
  const tally = (n) => h('svg', { viewBox: `0 0 ${n * 8 + 8} 24`, role: 'img', 'aria-label': String(n) }, h('path', { d: Array.from({ length: n }, (_, i) => i % 5 === 4 ? `M${i * 8 - 32} 19 ${i * 8 + 2} 5` : `M${i * 8 + 5} 3l-1 18`).join('') }));
  $('wins').replaceChildren(...(history.length ? [h('h2', 'Wins tonight'), ...(wins.size ? [...wins].sort((a, b) => b[1] - a[1]).map(([n, c]) => h('div', h('span', n), tally(c))) : [h('div', 'Nobody yet')])] : []));

  const tip = games.find((g) => g.ready && !played.has(g.slug)), now = JSON.stringify([games, tip && tip.slug, [...played]]);
  if (now !== built) { built = now; buildCase(games, tip, played); }
  const votes = (g) => players.filter((p) => p.vote === g.slug), most = Math.max(0, ...games.map((g) => votes(g).length)), ahead = most ? games.filter((g) => votes(g).length === most) : [];
  for (const g of games) slots.get(g.slug).slot.classList.toggle('lead', ahead.includes(g));
  for (const p of players) {
    const old = standing.get(p.seat), to = slots.get(p.vote);
    if (old && old.slug === p.vote) continue;
    if (old) { old.el.remove(); standing.delete(p.seat); }
    if (to) { const el = piece(p, 40); to.riders.append(el); standing.set(p.seat, { slug: p.vote, el }); if (!firstLook) setTimeout(sound, 330, 'thud'); }
  }
  if (firstLook) setTimeout(() => $('boxes').classList.add('open'), 120); // the cupboard doors swing open once
  firstLook = false;
  const total = players.filter((p) => p.vote).length, lead = ahead.length === 1 ? ahead[0] : null;
  $('prompt').textContent = !games.length ? 'Welcome to Game Night' : empty === 4 ? 'Four seats to fill. Scan the code with your phone to sit down.' : empty ? `${empty === 1 ? 'One seat' : empty === 2 ? 'Two seats' : 'Three seats'} still to fill. Scan the code with your phone.`
    : !total ? (tip ? `Everyone is here. Vote on your phones, or ${played.size ? 'go on' : 'start'} with ${tip.title}` : 'Everyone is here. Vote on your phones, or take down a box') : lead ? (most === 4 ? `Everybody wants ${lead.title}` : `${lead.title} is ahead with ${most} vote${most > 1 ? 's' : ''}`) : `A tie between ${and(ahead.map((g) => g.title))}`;
  $('open').hidden = !lead || !!empty; $('open').onclick = () => lead && info(lead);
  if (shown && $('info').open) startRow();
}

// ---------- one game, taken off the shelf ----------
let shown = null;
const light = (c) => { const m = /^#?([0-9a-f]{6})$/i.exec(c || ''); if (!m) return null; const [r, g, b] = [0, 2, 4].map((i) => { const v = parseInt(m[1].slice(i, i + 2), 16) / 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
const contrast = (a, b) => { const x = light(a), y = light(b); return x == null || y == null ? 0 : (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
const legible = (want, bg, need) => contrast(want, bg) >= need ? want : contrast('#ffffff', bg) > contrast('#2a0d0a', bg) ? '#ffffff' : '#2a0d0a';
function startRow() {
  const g = shown, d = $('info'), row = d.querySelector('.start'); if (!row) return;
  const empty = data.players.filter((p) => !p.joined && !p.bot), n = empty.length, fans = data.players.filter((p) => p.vote === g.slug && p.name).map((p) => p.name);
  const key = JSON.stringify([n, fans]); if (row.dataset.key === key) return; row.dataset.key = key;
  row.replaceChildren(...(!g.ready ? [h('p', 'Still being made. It comes out of its brown paper as soon as it can be played.')] : n ? [
    h('p', `${n === 4 ? 'All four seats are' : n === 1 ? 'One seat is' : n === 2 ? 'Two seats are' : 'Three seats are'} empty. This game needs all four: scan the code with a phone, or let a robot play.`),
    h('button.btn', { onclick: async () => { for (const p of empty) await host('bot', { seat: p.seat, on: true }); } }, n === 1 ? 'Add a robot' : `Add ${['', '', 'two', 'three', 'four'][n]} robots`), filmButton(g)]
    : [h('button.btn.go', { onclick: async () => { unlockAudio(); const r = await host('start', { slug: g.slug }); if (!r.error) d.close(); } }, 'Play'), filmButton(g),
      h('p', fans.length ? `${and(fans)} voted for this one. ` : '', 'All four seats are ready. Keep your phones to yourselves.')]));
}
// The how-to-play film. A running game waits, and stays paused until somebody presses Carry on
const filmButton = (g) => g.film && h('button.btn.watch', { onclick: () => film(g) }, h('svg', { viewBox: '0 0 20 20', width: 18, height: 18, 'aria-hidden': 'true' }, h('path', { d: 'M4 2.5v15L17.5 10z', fill: 'currentColor' })), 'Watch how to play');
function film(g) {
  const d = $('film'), v = h('video', { src: `/games/${g.slug}/howto.mp4`, controls: true, autoplay: true, playsinline: true, preload: 'auto' });
  if (data.session && !data.session.paused && !data.session.over) host('pause');
  v.addEventListener('ended', () => d.close()); v.addEventListener('error', () => { d.close(); toast('The film could not be played.'); });
  d.replaceChildren(v, h('button.btn', { onclick: () => d.close() }, 'Close')); d.showModal(); v.focus(); const p = v.play(); if (p) p.catch(() => {});
}
$('film').addEventListener('close', () => $('film').replaceChildren()); // stops the sound too
function info(g, inGame) {
  const d = $('info'), c = g.colors || {}, bg = g.ready || inGame ? c.bg || '#ffffff' : '#e9d8bd', ink = legible(c.ink, bg, 4.5), accent = c.accent || '#c9382b';
  for (const [k, v] of Object.entries({ '--bg': bg, '--ink': ink, '--accent': accent, '--on': legible('#ffffff', accent, 4.5), '--num': contrast(accent, bg) >= 3 ? accent : ink })) d.style.setProperty(k, v);
  shown = inGame ? null : g;
  const side = { competitive: 'Everyone for themselves', cooperative: 'All four together', coop: 'All four together', 'co-op': 'All four together', teams: 'Two against two' }[String(g.mode).toLowerCase()] || cap(g.mode);
  const facts = [['to play', g.minutes], ['sides', side], ['mood', cap(g.energy)], ['kind of game', cap(g.genre)]].filter((f) => f[1]);
  const rules = (g.howToPlay || []).length > 0 && h('ol', g.howToPlay.map((s) => h('li', s))), close = h('button.btn.close', { onclick: () => d.close() }, inGame ? 'Close' : 'Put it back');
  d.replaceChildren(close, inGame ? h('div.sheet.only', h('h2', g.title), filmButton(g), rules) : h('div.sheet', h('div.hold', cube(g, 'div')),
    h('div.words', h('h2', g.title), g.tagline && h('p.tag', g.tagline), h('dl.facts', facts.map(([k, v]) => h('div', h('dt', k), h('dd', v)))), h('div.start')),
    rules && h('div.rules', h('h3', 'How to play', data.games.length > 1 && h('small', `Number ${allGames().findIndex((x) => x.slug === g.slug) + 1} in the suggested order of the evening`)), rules)));
  startRow(); if (!d.open) d.showModal(); d.scrollTop = 0;
  const go = d.querySelector('.go'); if (go) go.focus({ focusVisible: false });
}
$('info').addEventListener('click', (e) => { if (e.target === $('info')) $('info').close(); });

async function table() {
  const s = data.session;
  $('gtitle').textContent = s.title;
  const need = new Set((!s.over && data.view && data.view.waiting) || []);
  $('who').replaceChildren(...s.players.map((p) => h('div.pl', { class: (need.has(p.seat) ? 'need ' : '') + (data.players[p.seat].online ? '' : 'away ') + (s.players.map((q) => q.name).join('').length + s.title.length > 40 ? 'long' : '') }, token(p, 20), h('b', p.name))));
  // A short step of a reveal runs by itself: no clock, or people think they are late for something
  clock = s.timer ? { left: s.timer.left, at: performance.now(), running: s.timer.running, on: true, quiet: s.timer.step && !need.size } : { on: false };
  $('paused').hidden = !s.paused || !!s.over;
  const away = data.players.filter((p) => !p.online).map((p) => p.name || 'an empty seat');
  $('rejoin').hidden = !away.length || !data.url;
  if (data.url && $('qr2').dataset.for !== data.url) { $('qr2').dataset.for = data.url; $('qr2').src = '/api/qr.svg?' + encodeURIComponent(data.url); $('addr2').textContent = data.url.replace(/^http:\/\/|\/join$/g, ''); }
  $('pausenote').textContent = away.length ? 'Waiting for ' + away.join(' and ') + ' to reconnect.' : 'Everyone is connected.';
  if (!game || game.id !== s.id) {
    if (loading === s.id) return;
    loading = s.id; if (game) game.screen.close(); game = null; shownOver = null; $('over').hidden = true;
    const api = { h, token, players: s.players, sound, tone, noise, timeLeft, meta: { slug: s.slug, title: s.title, colors: s.colors },
      act: (action) => host('act', { action }), reducedMotion: matchMedia('(prefers-reduced-motion:reduce)').matches };
    try { const screen = await loadGame(s.slug, 'table', $('stage'), api); game = { id: s.id, screen }; } catch (e) { console.error(e); toast('This game could not be shown: ' + e.message); loading = null; return; }
    loading = null;
    if (!data.session) { game.screen.close(); game = null; return; }
    if (data.session.id !== game.id) return table();
  }
  try { game.screen.render(data.view, { events: data.events || [], over: data.session.over, paused: data.session.paused, timer: data.session.timer, players: data.session.players }); data.events = []; } catch (e) { console.error(e); }
  if (s.over && shownOver !== s.id) {
    shownOver = s.id; const id = s.id;
    setTimeout(() => { if (!data.session || data.session.id !== id) return; $('headline').textContent = s.over.headline; $('detail').textContent = s.over.detail || ''; $('champs').replaceChildren(...(s.over.winners || []).map((i) => piece(s.players[i], 44))); $('over').hidden = false; sound((s.over.winners || []).length ? 'win' : 'lose'); }, 2200);
  }
}
function timeLeft() { return clock.on ? Math.max(0, clock.left - (clock.running ? performance.now() - clock.at : 0)) : null; }
setInterval(() => {
  const l = clock.quiet ? null : timeLeft(), el = $('clock');
  el.textContent = l == null || (data && data.session && data.session.over) ? '' : clockText(l);
  const low = l != null && l < 6000 && l > 0 && clock.running; el.classList.toggle('low', !!low);
  const sec = Math.ceil((l || 0) / 1000); if (low && sec !== lastTick) sound('tick'); lastTick = sec;
}, 150);

const muteText = () => { $('mute').textContent = isMuted() ? 'Sound off' : 'Sound on'; }; muteText();
$('mute').onclick = () => { setMuted(!isMuted()); muteText(); };
$('pause').onclick = () => host(data.session.paused ? 'resume' : 'pause');
$('resume').onclick = () => host('resume');
$('rules').onclick = () => info({ ...data.session, howToPlay: data.session.howToPlay }, true);
$('again').onclick = () => host('restart');
$('back').onclick = () => host('quit');
let sure = 0;
const sureText = () => { const on = Date.now() - sure < 3500; $('quit').textContent = on ? 'End the game?' : 'Back to shelf'; $('quit').classList.toggle('sure', on); };
$('quit').onclick = () => { if (data.session.over || Date.now() - sure < 3500) { sure = 0; sureText(); return host('quit'); } sure = Date.now(); sureText(); setTimeout(sureText, 3600); toast('Press again to end this game and go back to the shelf.'); };

listen(() => '/api/stream?role=host', (d) => {
  data = d;
  const on = !!d.session; $('shelf').hidden = on; $('table').hidden = !on;
  if (on) { if ($('info').open && $('info').dataset.keep !== '1' && !game) $('info').close(); table(); }
  else { if (game) { game.screen.close(); game = null; } shelf(); }
}, (ok) => { $('offline').hidden = ok; });
