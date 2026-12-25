'use strict';
// Game Night server. No dependencies: the Mac shows the table, phones on the same Wi-Fi are private hands.
const http = require('http');
const fs = require('fs');
const os = require('os');
const path = require('path');
const crypto = require('crypto');
const { Session, makeRng } = require('./lib/session');
const games = require('./lib/games');
const qrcode = require('./lib/qrcode');

const DATA = process.env.GN_DATA || path.join(__dirname, '.data');
const SPEED = Number(process.env.GN_SPEED) || 1; // tests run timers faster
const BOT_MS = Number(process.env.GN_BOT_MS) || 900;
const PING_MS = Number(process.env.GN_PING) || 8000;
const MISSED = 3; // a screen that leaves this many pings unanswered is asleep or gone
const SEATS = [
  { color: '#ff5a4f', shape: 'circle' }, { color: '#3fa9ff', shape: 'square' },
  { color: '#ffc928', shape: 'triangle' }, { color: '#46c96b', shape: 'diamond' },
];
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.svg': 'image/svg+xml', '.json': 'application/json', '.png': 'image/png', '.mp4': 'video/mp4' };

let port = Number(process.env.PORT || process.env.GN_FIRST_PORT) || 4040;
let players = SEATS.map((s, seat) => ({ seat, ...s, name: '', token: null, bot: false }));
let session = null;
let history = [];
const streams = new Set(); // {id, res, role, token, seat, last, missed}
let botTimer = null, saveTimer = null;

// Prints each different mistake once, so that a broken game cannot flood the window
const told = new Set();
function complain(where, err) { const k = where + (err && err.message); if (told.has(k) || told.size > 500) return; told.add(k); console.error(where, err); }

// ---------- saved data ----------
const file = (n) => path.join(DATA, n);
function readNight(n) { try { const d = JSON.parse(fs.readFileSync(file(n), 'utf8')); return d && Array.isArray(d.players) && d.players.length === 4 ? d : null; } catch { return null; } }
let readable = false; // is the file on disk worth keeping as the older copy?
function writeJson(n, value) {
  fs.mkdirSync(DATA, { recursive: true });
  fs.writeFileSync(file(n + '.tmp'), JSON.stringify(value));
  if (readable) try { fs.renameSync(file(n), file('night.old.json')); } catch {} // the one before, in case this one is damaged
  fs.renameSync(file(n + '.tmp'), file(n)); readable = true;
}
function saveSoon() { if (!saveTimer) saveTimer = setTimeout(saveNow, 150); }
function saveNow() {
  clearTimeout(saveTimer); saveTimer = null;
  try { writeJson('night.json', { players, history, session: session ? session.save() : null }); }
  catch (err) { complain('Could not save the night:', err); }
}
function load() {
  const now = readNight('night.json'), d = now || readNight('night.old.json');
  readable = !!now;
  if (!d) return;
  players = players.map((p, i) => { const o = d.players[i] || {}, token = typeof o.token === 'string' && o.token ? o.token : null; return { ...p, name: cleanName(o.name), token, bot: !token && !!o.bot }; });
  history = (Array.isArray(d.history) ? d.history : []).filter((h) => h && h.result && Array.isArray(h.players));
  if (!d.session) return;
  try {
    const g = games.check(d.session.slug);
    if (g.problems.length) throw new Error(g.problems.join(', '));
    if (d.session.players.length !== 4) throw new Error('it needs four players');
    session = open({ slug: d.session.slug, players: d.session.players, saved: d.session }, g);
  } catch (err) {
    console.error('Could not reopen the saved game:', err.message);
    try { fs.writeFileSync(file('night.not-reopened.json'), JSON.stringify(d)); } catch {}
  }
}

// ---------- network address ----------
function addresses() {
  const out = [];
  for (const [name, list] of Object.entries(os.networkInterfaces())) for (const a of list || []) {
    if (a.family !== 'IPv4' || a.internal || a.address.startsWith('169.254.')) continue;
    out.push({ name, address: a.address, rank: (/^en0$/.test(name) ? 0 : /^en/.test(name) ? 1 : 5) + (/^(192\.168|10|172\.(1[6-9]|2\d|3[01]))\./.test(a.address) ? 0 : 3) });
  }
  return out.sort((a, b) => a.rank - b.rank).map((a) => a.address);
}
const joinUrl = () => { const a = addresses()[0]; return a ? `http://${a}:${port}/join` : null; };

// ---------- pushing state ----------
const connected = (seat) => [...streams].some((s) => s.role === 'phone' && s.seat === seat && s.token === players[seat].token);
const publicPlayers = () => players.map((p) => ({ seat: p.seat, name: p.name, color: p.color, shape: p.shape, joined: !!p.token, bot: p.bot, vote: session ? null : p.vote || null, online: p.bot || connected(p.seat) }));
const hasFilm = (slug) => fs.existsSync(path.join(games.ROOT, slug, 'howto.mp4')); // made by tools/video/make.js
function gameInfo(g) { const m = g.meta || {}; return { ...m, slug: g.slug, film: hasFilm(g.slug), ready: !g.problems.length, problems: g.problems }; }
function sessionInfo() {
  if (!session) return null;
  const { title, howToPlay, colors } = session.meta;
  return { id: session.id, slug: session.slug, title, howToPlay, colors, film: hasFilm(session.slug), paused: session.paused, over: session.result, timer: session.timerView(), players: session.players };
}
function send(s, payload, force) {
  // The timer's remaining time always changes, so leave it out when deciding whether anything is new
  const t = payload.session && payload.session.timer;
  const key = JSON.stringify(t ? { ...payload, session: { ...payload.session, timer: { ...t, left: 0 } } } : payload);
  if (!force && s.last === key) return;
  if (s.res.writableLength > 4e6) return s.res.destroy(); // it stopped listening; it gets the latest state when it reconnects
  s.last = key;
  s.res.write('data: ' + JSON.stringify(payload) + '\n\n');
}
function push(events = [], only = null) {
  const pl = publicPlayers(), info = sessionInfo();
  const list = only ? [only] : [...streams];
  let shelf = null;
  for (const s of list) {
    if (s.role === 'host') {
      shelf = shelf || games.list().map(gameInfo);
      send(s, { players: pl, session: info, view: session ? session.tableView() : null, events, games: session ? undefined : shelf, history, url: joinUrl(), addresses: addresses().map((a) => `${a}:${port}`) }, !!only);
    } else {
      const valid = s.seat != null && players[s.seat].token === s.token;
      shelf = shelf || (session ? null : games.list().map(gameInfo));
      send(s, { players: pl, games: session ? undefined : shelf, you: valid ? s.seat : null, session: info, view: valid && session ? session.phoneView(s.seat) : null }, !!only);
    }
  }
}
function changed() {
  const events = session ? session.takeEvents() : [];
  if (session && session.result && !session.recorded) {
    session.recorded = true;
    if (!history.some((h) => h.id === session.id)) {
      history.push({ id: session.id, slug: session.slug, title: session.meta.title, at: Date.now(), result: session.result, players: session.players.map((p) => p.name) });
    }
  }
  push(events); saveSoon(); planBots();
}

// ---------- robots fill empty seats so one person can try a game alone ----------
function planBots(wait = BOT_MS) {
  if (botTimer || !session || session.paused || session.result || !session.players.some((p) => p.bot)) return;
  botTimer = setTimeout(() => {
    botTimer = null;
    if (!session || session.paused || session.result) return;
    const s = session, rng = makeRng({ s: crypto.randomInt(2 ** 31) }), wanted = []; let stuck = false;
    for (const p of rng.shuffle(s.players.filter((x) => x.bot))) { // those the game waits for go first, those who merely may move go last
      try { const needed = s.phoneView(p.seat).yourMove; stuck = stuck || needed; needed ? wanted.unshift(p) : wanted.push(p); } catch (err) { complain(`[${s.slug}] seat ${p.seat}:`, err); }
    }
    for (const p of wanted) for (let tries = 0; tries < 5; tries++) {
      try {
        const move = s.game.bot(s.phoneView(p.seat), p.seat, rng);
        if (!move) break;
        if (!s.act(p.seat, move)) return; // one move at a time; the change plans the next one
      } catch (err) { complain(`[${s.slug}] robot in seat ${p.seat}:`, err); break; }
    }
    if (stuck) planBots(BOT_MS * 3); // every move was refused: no hurry, but try again with other luck
  }, wait / SPEED);
}

const clock = { now: () => Date.now(), clear: clearTimeout, set: (fn, ms) => setTimeout(() => { try { fn(); } catch (err) { complain('A timer in the game failed:', err); } }, ms) };
function open(opts, { game, meta }) { const s = new Session({ speed: SPEED, clock, game, ...opts }); s.meta = meta; s.listeners.add(changed); s.recorded = !!s.result; return s; }
function closeSession() { if (session) session.dispose(); session = null; clearTimeout(botTimer); botTimer = null; }
function start(slug) {
  const g = games.check(slug);
  if (g.problems.length) return 'That game is not ready: ' + g.problems.join(', ');
  if (players.some((p) => !p.token && !p.bot)) return 'Every seat needs a player or a robot first.';
  let next;
  try { next = open({ slug, players, seed: crypto.randomInt(2 ** 31) }, g); } catch (err) { console.error(err); return 'That game failed to start: ' + err.message; }
  closeSession(); session = next; for (const p of players) p.vote = null; changed();
  return null;
}

// ---------- http ----------
const isLocal = (req) => /^(::1|127\.0\.0\.1|::ffff:127\.0\.0\.1)$/.test(req.socket.remoteAddress || '') && /^(localhost|127\.0\.0\.1|\[::1\])(:\d+)?$/.test(req.headers.host || '');
function reply(res, code, body, type = 'application/json') { res.writeHead(code, { 'Content-Type': type, 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' }); res.end(type === 'application/json' ? JSON.stringify(body) : body); }
function sendFile(res, full) {
  fs.readFile(full, (err, buf) => { if (err) return reply(res, 404, { error: 'Not found' }); reply(res, 200, buf, TYPES[path.extname(full)] || 'application/octet-stream'); });
}
// Browsers ask for a film piece by piece, and Safari plays nothing without it
function sendFilm(req, res, full) {
  fs.stat(full, (err, st) => {
    if (err || !st.isFile()) return reply(res, 404, { error: 'Not found' });
    const m = /^bytes=(\d*)-(\d*)$/.exec(req.headers.range || ''), head = { 'Content-Type': 'video/mp4', 'Accept-Ranges': 'bytes', 'Cache-Control': 'no-cache', 'X-Content-Type-Options': 'nosniff' };
    let from = 0, to = st.size - 1, part = false;
    if (m && (m[1] || m[2])) { part = true; if (m[1]) { from = Number(m[1]); if (m[2]) to = Math.min(to, Number(m[2])); } else from = Math.max(0, st.size - Number(m[2])); }
    if (from > to) { res.writeHead(416, { 'Content-Range': `bytes */${st.size}` }); return res.end(); }
    res.writeHead(part ? 206 : 200, { ...head, 'Content-Length': to - from + 1, ...(part ? { 'Content-Range': `bytes ${from}-${to}/${st.size}` } : {}) });
    const file = fs.createReadStream(full, { start: from, end: to }); file.on('error', () => res.destroy()); res.on('close', () => file.destroy()); file.pipe(res);
  });
}
function body(req) {
  return new Promise((resolve, reject) => {
    if (!/^application\/json/.test(req.headers['content-type'] || '')) return reject(new Error('Expected JSON'));
    let s = ''; req.setEncoding('utf8');
    req.on('data', (c) => { s += c; if (s.length > 200000) { reject(new Error('Too large')); req.destroy(); } });
    req.on('end', () => { try { const v = JSON.parse(s); v && typeof v === 'object' ? resolve(v) : reject(new Error('Bad JSON')); } catch { reject(new Error('Bad JSON')); } });
    req.on('error', reject);
  });
}
const cleanName = (n) => [...(typeof n === 'string' ? n : '').replace(/[\p{C}<>]/gu, '').trim()].slice(0, 14).join('');
const seatAt = (n) => (Number.isInteger(n) ? players[n] : undefined);
const seatOf = (token) => (token ? players.findIndex((p) => p.token === token) : -1);

const routes = {
  '/api/alive'(b) { for (const s of streams) if (s.id === b.stream) s.missed = 0; return { ok: true }; },
  '/api/join'(b, from) {
    const seat = b.seat, name = cleanName(b.name), p = seatAt(seat);
    if (!p) return { error: 'Pick a seat.' };
    if (!name) return { error: 'Type your name first.' };
    const fresh = p.token && Date.now() - p.joinedAt < PING_MS; // sat down a moment ago, the phone is still connecting
    const again = p.token && (p.token === b.token || (fresh && p.joinedFrom === from && p.name === name)); // tapped twice
    if (p.token && !again && (fresh || connected(seat))) return { error: 'Somebody is already sitting there.' };
    if (players.some((q) => q.seat !== seat && q.token && q.token !== b.token && q.name.toLowerCase() === name.toLowerCase())) return { error: 'That name is taken.' };
    const old = seatOf(b.token);
    if (session && old >= 0 && old !== seat) return { error: 'You can change seats between games.' };
    if (old >= 0 && old !== seat) Object.assign(players[old], { token: null, name: '', vote: null });
    if (!again) Object.assign(p, { token: crypto.randomBytes(16).toString('hex'), vote: null, joinedAt: Date.now(), joinedFrom: from });
    p.name = name; p.bot = false;
    if (session && !session.result) Object.assign(session.players[seat], { bot: false }); // a real person takes over the seat, but keeps its name in this game
    changed();
    return { ok: true, token: p.token, seat };
  },
  '/api/leave'(b) {
    const seat = seatOf(b.token);
    if (seat < 0) return { ok: true };
    if (session && !session.result) return { error: 'Finish or close the game first.' };
    Object.assign(players[seat], { token: null, name: '', vote: null }); changed();
    return { ok: true };
  },
  '/api/act'(b) {
    const seat = seatOf(b.token);
    if (seat < 0) return { error: 'This phone has no seat. Join again.' };
    if (!session || b.session !== session.id) return { error: 'That game has ended.' };
    const refused = session.act(seat, b.action);
    return refused ? { error: refused } : { ok: true };
  },
  '/api/vote'(b) {
    const seat = seatOf(b.token), slug = String(b.slug);
    if (seat < 0 || session) return { error: 'You can vote between games.' };
    if (games.check(slug).problems.length) return { error: 'That game is not ready yet.' };
    players[seat].vote = players[seat].vote === slug ? null : slug; changed();
    return { ok: true };
  },
  '/api/pause'(b) {
    if (seatOf(b.token) < 0 || !session) return { error: 'No game to pause.' };
    session.pause(); return { ok: true };
  },
  '/api/host'(b) {
    const s = session;
    switch (b.cmd) {
      case 'start': {
        if (s && !s.result && s.slug === b.slug) return { ok: true }; // Play was pressed twice
         const e = start(String(b.slug)); return e ? { error: e } : { ok: true }; }
      case 'restart': { if (!s) return { error: 'No game is open.' }; const e = start(s.slug); return e ? { error: e } : { ok: true }; }
      case 'quit': closeSession(); changed(); return { ok: true };
      case 'pause': if (s) s.pause(); return { ok: true };
      case 'resume': if (s) s.resume(); return { ok: true };
      case 'skip': if (!process.env.GN_TEST) return { error: 'Unknown command.' }; if (s && s.timerInfo && !s.paused) s.fire(s.timerInfo); return { ok: true }; // tests only
      case 'act': { if (!s) return { error: 'No game is open.' }; const e = s.act(-1, b.action); return e ? { error: e } : { ok: true }; }
      case 'bot': {
        const p = seatAt(b.seat); if (!p) return { error: 'No such seat.' };
        if (s && !s.result) return { error: 'Close the game first.' };
        if (b.on && p.token) return { error: 'A person is sitting there.' };
        p.bot = !!b.on; p.name = p.bot ? ['Bolt', 'Cog', 'Gizmo', 'Sprocket'][p.seat] : ''; changed(); return { ok: true };
      }
      case 'free': {
        const p = seatAt(b.seat); if (!p) return { error: 'No such seat.' };
        p.token = null; p.vote = null; if (!s || s.result) { p.name = ''; p.bot = false; } changed(); return { ok: true };
      }
      case 'clearHistory': history = []; changed(); return { ok: true };
      default: return { error: 'Unknown command.' };
    }
  },
};

const server = http.createServer(async (req, res) => {
  res.on('error', () => {}); // the other side went away
  try {
    const url = new URL('http://x' + req.url), p = url.pathname;
    if (req.method === 'POST') {
      if (!Object.hasOwn(routes, p)) return reply(res, 404, { error: 'Not found' });
      if (p === '/api/host' && !isLocal(req)) return reply(res, 403, { error: 'Only the Mac can do that.' });
      return reply(res, 200, routes[p](await body(req), req.socket.remoteAddress));
    }
    if (req.method !== 'GET') return reply(res, 405, { error: 'Not allowed' });
    if (p === '/') { if (isLocal(req)) return sendFile(res, path.join(__dirname, 'public', 'host.html')); res.writeHead(302, { Location: '/join' }); return res.end(); }
    if (p === '/join') return sendFile(res, path.join(__dirname, 'public', 'phone.html'));
    if (p === '/favicon.ico') { res.writeHead(204); return res.end(); }
    if (p === '/api/qr.svg') {
      const q = qrcode(0, 'M'); q.addData(joinUrl() || 'http://localhost'); q.make();
      return reply(res, 200, q.createSvgTag({ cellSize: 8, margin: 16, scalable: true }), 'image/svg+xml');
    }
    if (p === '/api/hello') return reply(res, 200, { app: 'Game Night' });
    if (p === '/api/stream') {
      const role = url.searchParams.get('role') === 'host' ? 'host' : 'phone';
      if (role === 'host' && !isLocal(req)) return reply(res, 403, { error: 'Only the Mac can show the table.' });
      if (streams.size >= 100) return reply(res, 503, { error: 'Too many screens are open.' });
      const token = url.searchParams.get('token') || '', seat = role === 'phone' ? seatOf(token) : -1;
      res.writeHead(200, { 'Content-Type': 'text/event-stream', 'Cache-Control': 'no-store', Connection: 'keep-alive', 'X-Accel-Buffering': 'no' });
      const s = { id: crypto.randomBytes(8).toString('hex'), res, role, token, seat: seat < 0 ? null : seat, last: null, missed: 0 };
      streams.add(s); res.on('close', () => { streams.delete(s); push(); });
      push([], s); res.write('retry: 1500\n\n'); push();
      return;
    }
    const m = p.match(/^\/(public|games)\/([A-Za-z0-9_./-]+)$/);
    if (m && !m[2].split('/').some((x) => x === '' || x.startsWith('.')) && TYPES[path.extname(p)] && !/^\/games\/.*(\.json|\/(game|test)\.js)$/i.test(p)) { const full = m[1] === 'games' ? path.join(games.ROOT, m[2]) : path.join(__dirname, 'public', m[2]); return p.endsWith('.mp4') ? sendFilm(req, res, full) : sendFile(res, full); }
    return reply(res, 404, { error: 'Not found' });
  } catch (err) {
    const junk = /JSON|Too large|Invalid URL|aborted/.test(err.message);
    if (!junk) complain(req.url, err);
    if (!res.headersSent) reply(res, junk ? 400 : 500, { error: 'Something went wrong. Try that again.' });
  }
});

// Every screen answers each ping (see listen in client.js). A locked phone can look connected for many minutes, so silence is what counts.
let noTable = 0, lastUrl = null;
setInterval(() => {
  for (const s of streams) if (s.missed++ >= MISSED) s.res.destroy(); else s.res.write(`event: ping\ndata: ${s.id}\n\n`);
  noTable = [...streams].some((s) => s.role === 'host') ? 0 : noTable + 1;
  if (noTable >= MISSED && session) session.pause(); // nobody can see the table
  if (joinUrl() !== lastUrl) { lastUrl = joinUrl(); push(); } // the Mac moved to another Wi-Fi
}, PING_MS).unref();
server.on('error', (err) => {
  if (server.listening) return complain('Network:', err);
  if (err.code !== 'EADDRINUSE' || process.env.PORT || ++tried > 20) { console.error(err.message); process.exit(1); }
  // Is it our own table, started twice? Then show that one: two servers would fight over the same saved night.
  const next = () => server.listen(++port, '0.0.0.0');
  fetch(`http://127.0.0.1:${port}/api/hello`, { signal: AbortSignal.timeout(1500) }).then((r) => r.json()).then((r) => {
    if (r.app !== 'Game Night') return next();
    console.log(`\n  Game Night is already on: http://localhost:${port}\n  You can close this window.\n`); show(); setTimeout(() => process.exit(0), 300);
  }, next);
});
let tried = 0;
const show = () => { if (process.argv.includes('--open')) require('child_process').execFile('open', [`http://localhost:${port}`], () => {}); };
server.on('listening', () => {
  port = server.address().port;
  console.log(`\n  Game Night is on.\n  Table (this Mac):  http://localhost:${port}\n  Phones (same Wi-Fi): ${joinUrl() || 'no Wi-Fi address found'}\n  Press Control-C to stop.\n`);
  if (process.send) process.send({ port });
  show();
  // Last net: a mistake in one game must not end the evening
  process.on('uncaughtException', (err) => complain('Something went wrong:', err));
});
for (const out of [process.stdout, process.stderr]) out.on('error', () => {}); // the window was closed
for (const sig of ['SIGINT', 'SIGTERM', 'SIGHUP']) process.on(sig, () => { if (session) session.pause(); saveNow(); process.exit(0); });
load();
if (process.env.PORT === '0') port = 0;
server.listen(port, '0.0.0.0');
