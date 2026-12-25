import { h, token, post, listen, toast, sound, tone, noise, unlockAudio, clockText, loadGame } from './client.js';
const $ = (id) => document.getElementById(id);
const KEY = 'gn-token' + (new URLSearchParams(location.search).get('as') || ''); // ?as=2 gives a second pretend phone in one browser
const store = { get(k) { try { return localStorage.getItem(k) || ''; } catch { return ''; } }, set(k, v) { try { localStorage.setItem(k, v); } catch {} } };
let mine = store.get(KEY), data = null, game = null, loading = null, name = store.get('gn-name'), clock = { on: false }, wasNeeded = false, running = null, ending = null, line;
addEventListener('pointerdown', unlockAudio);
window.gn = { get data() { return data; } }; // read by tools/play.js; holds only what this phone may see

// A player's shape as a painted wooden piece with an edge you could pick it up by
const SHAPE = { circle: 'M12 2a10 10 0 1 0 .01 0z', square: 'M3 3h18v18H3z', triangle: 'M12 2 23 21H1z', diamond: 'M12 1 23 12 12 23 1 12z' };
function piece(p, size) {
  const d = SHAPE[p.shape], path = (fill, move, more) => h('path', { d, fill, transform: move, 'stroke-linejoin': 'round', ...more });
  return h('svg.piece', { viewBox: '0 0 27 25', width: size, height: size, 'aria-hidden': 'true' },
    path('#2a0d0a', 'translate(3 1)', { stroke: '#2a0d0a', 'stroke-width': 1.6 }), path(p.color, 'translate(2.4 .8)'), path('rgba(40,5,0,.5)', 'translate(2.4 .8)'),
    path(p.color, null, { stroke: '#2a0d0a', 'stroke-width': 1 }), path('none', 'translate(1.9 1.9) scale(.84)', { stroke: 'rgba(255,255,255,.5)', 'stroke-width': 1.3 }));
}

function join() {
  if ($('name') && $('stage').dataset.view === 'join') return drawSeats(); // keep what is being typed
  $('stage').dataset.view = 'join';
  const input = h('input#name', { maxlength: 14, placeholder: 'Type your name', autocomplete: 'given-name', autocapitalize: 'words', enterkeyhint: 'done', value: name,
    oninput: (e) => { name = e.target.value; input.classList.remove('ask'); drawSeats(); }, onkeydown: (e) => { if (e.key === 'Enter') input.blur(); } });
  $('stage').replaceChildren(h('div.lobby', h('h1', 'Take a seat'), h('label', h('span.step', '1. What is your name?'), input), h('div.step#step2'), h('div.pick#pick')));
  drawSeats();
}
function drawSeats() {
  const free = data.players.some((p) => !(p.joined && p.online)), who = name.trim();
  $('step2').textContent = !free ? 'All four seats are taken. Somebody at the Mac can free one.' : who ? `2. Now choose your piece, ${who}` : '2. Choose your piece';
  const now = JSON.stringify(data.players); if ($('pick').dataset.now === now) return; $('pick').dataset.now = now; // do not swap a button under a finger
  $('pick').replaceChildren(...data.players.map((p) => { const busy = p.joined && p.online;
    return h('button', { disabled: busy, onclick: () => sit(p.seat) }, piece(p, 88), h('span.plank', h('span.sign', p.joined ? p.name : 'Sit here', busy ? h('small', 'is sitting here') : p.joined ? h('small', 'Is this you?') : p.bot && h('small', 'instead of a robot')))); }));
}
async function sit(seat) {
  if (!name.trim()) { const i = $('name'); i.classList.add('ask'); i.focus(); return toast('Type your name first, then choose your piece.'); }
  const r = await post('/api/join', { seat, name, token: mine });
  if (r.error) return toast(r.error);
  mine = r.token; store.set(KEY, mine); store.set('gn-name', name.trim()); line.reopen();
}
let shelfNow = '', rows = new Map();
function lobby() {
  const me = data.players[data.you], games = data.games.filter((g) => g.ready), now = JSON.stringify([me.name, games.map((g) => [g.slug, g.title, g.tagline, g.minutes])]);
  if ($('stage').dataset.view !== 'lobby' || now !== shelfNow) { // build once, so pictures do not flicker when somebody votes
    const top = $('stage').dataset.view === 'lobby' ? $('stage').scrollTop : 0; shelfNow = now; $('stage').dataset.view = 'lobby'; rows = new Map();
    for (const g of games) rows.set(g.slug, h('button', { 'aria-pressed': 'false', onclick: async () => { const r = await post('/api/vote', { token: mine, slug: g.slug }); if (r.error) toast(r.error); else sound('thud'); } },
      h('span.stand', h('span.tk'), h('img', { src: `/games/${g.slug}/cover.svg`, alt: '', style: { '--box': (g.colors && g.colors.bg) || '#444' } })), h('span.txt', h('b', g.title), h('small', g.tagline), h('small.min', g.minutes), h('span.mine', 'Your vote. Tap again to take it back.'))));
    $('stage').replaceChildren(h('div.lobby', h('h1', `Hello, ${me.name}`), h('p#say', { role: 'status' }), h('div.vote', [...rows.values()]),
      h('button.btn.quiet', { onclick: async () => { const r = await post('/api/leave', { token: mine }); if (r.error) toast(r.error); } }, 'Change name or seat')));
    $('stage').scrollTop = top;
  }
  const voted = games.find((g) => g.slug === me.vote), people = data.players.filter((p) => p.joined || p.bot), late = people.filter((p) => !p.bot && !p.vote && p.seat !== data.you).map((p) => p.name);
  const chose = voted && `You chose ${voted.title}${/[.!?]$/.test(voted.title) ? '' : '.'}`;
  $('say').textContent = !games.length ? 'You are in. The games are still being made and will appear here.' : !voted ? 'Tap the game you would like to play. Your piece will stand on its box on the Mac.'
    : people.length < 4 ? `${chose} Waiting for everyone to sit down.` : late.length ? `${chose} ${late.length > 1 ? 'Some of you are' : late[0] + ' is'} still choosing.` : `${chose} Now somebody presses Play on the Mac.`;
  for (const [slug, row] of rows) {
    const on = me.vote === slug; row.classList.toggle('on', on); row.setAttribute('aria-pressed', on);
    row.querySelector('.tk').replaceChildren(...data.players.filter((p) => p.vote === slug).map((p) => piece(p, 28)));
  }
}
async function play() {
  const s = data.session; $('stage').dataset.view = 'game';
  clock = s.timer && !s.over ? { on: true, quiet: s.timer.step && !(data.view && data.view.yourMove), left: s.timer.left, at: performance.now(), running: s.timer.running } : { on: false };
  if (!game || game.id !== s.id) {
    if (loading === s.id) return;
    loading = s.id; if (game) game.screen.close(); game = null;
    const root = h('div#root'); root.style.minHeight = '100%'; $('stage').replaceChildren(root);
    const api = { h, token, you: data.you, players: s.players, sound, tone, noise, toast, timeLeft, meta: { slug: s.slug, title: s.title, colors: s.colors },
      act: async (action) => { const r = await post('/api/act', { token: mine, session: s.id, action }); if (r.error) toast(r.error); return r; } };
    try { const screen = await loadGame(s.slug, 'phone', root, api); game = { id: s.id, screen, root }; } catch (e) { console.error(e); toast('This game could not be shown: ' + e.message); loading = null; return; }
    loading = null;
    if (!data.session) { game.screen.close(); game = null; return draw(); }
    if (data.session.id !== game.id) return play();
  }
  const now = data.session, note = $('note');
  // The Mac tells who won. Phones that were playing wait until it has done so, and then show the result too
  if (!now.over) running = now.id;
  else if (running === now.id) { running = null; ending = { id: now.id, until: performance.now() + 2600 }; setTimeout(() => { ending = null; draw(); }, 2600); }
  if (now.over && ending && ending.id === now.id && performance.now() < ending.until) { if (note) note.remove(); wasNeeded = false; $('stage').prepend(h('div.veil#note', 'Look at the Mac!')); return; }
  try { game.screen.render(data.view, { over: now.over, paused: now.paused, timer: now.timer, players: now.players }); } catch (e) { console.error(e); }
  if (note) note.remove();
  if (now.over) $('stage').prepend(h('div.done#note', now.over.headline));
  else if (now.paused) $('stage').prepend(h('div.veil#note', 'Paused. Press Carry on at the Mac.'));
  const needed = !!(data.view && data.view.yourMove) && !now.paused && !now.over;
  if (needed && !wasNeeded) { if (navigator.vibrate) navigator.vibrate(60); sound('tap'); }
  wasNeeded = needed;
}
function draw() {
  $('bar').hidden = data.you == null;
  if (data.you != null) { const p = data.session ? data.session.players[data.you] : data.players[data.you]; $('me').replaceChildren(token(p, 22), p.name); }
  if (game && (!data.session || data.you == null)) { game.screen.close(); game = null; }
  if (data.you == null) join(); else if (data.session) play(); else { clock = { on: false }; lobby(); }
}
function timeLeft() { return clock.on ? Math.max(0, clock.left - (clock.running ? performance.now() - clock.at : 0)) : null; }
setInterval(() => { const l = clock.quiet ? null : timeLeft(); $('clock').textContent = l == null ? '' : clockText(l); }, 200);
$('menu').onclick = () => {
  const s = data.session, d = $('sheet'), close = () => d.close();
  d.replaceChildren(h('div', h('h2', s ? s.title : 'Game Night'),
    s && !s.over && !s.paused && h('button.btn', { onclick: async () => { await post('/api/pause', { token: mine }); close(); } }, 'Pause the game'), !s && h('p', 'If your phone goes to sleep, just wake it. You keep your seat.'),
    h('button.btn.quiet', { onclick: close }, s ? 'Back to the game' : 'Close'), s && h('ol.steps', (s.howToPlay || []).map((x) => h('li', x)))));
  d.showModal(); d.scrollTop = 0;
};
line = listen(() => '/api/stream?role=phone&token=' + encodeURIComponent(mine), (d) => { data = d; draw(); }, (ok) => { $('offline').hidden = ok; });
