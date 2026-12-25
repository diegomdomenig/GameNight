'use strict';
// Everything that will go wrong in a living room
const { test } = require('node:test'), assert = require('node:assert').strict, fs = require('fs'), path = require('path'), net = require('net');
const { Night, sleep, until } = require('./living-room');
const night = (name, fn, env) => test(name, async () => { const n = new Night(env); try { await n.boot(); await fn(n); } finally { await n.end(); } });

night('everyone taps at the same instant, and each move counts once', async (n) => {
  const { table, phones } = await n.play('numbers');
  const r = await Promise.all([0, 1, 2, 3, 0, 1, 2, 3].map((seat) => n.act(seat, { type: 'pick', n: seat + 1 }, table)));
  assert.equal(r.filter((x) => x.ok).length, 4); assert.equal(r.filter((x) => /already/.test(x.error)).length, 4);
  await until(() => table.last.view.phase === 'reveal', 'the reveal'); assert.deepEqual(table.last.view.picks, [1, 2, 3, 4]);
  for (const [i, p] of phones.entries()) for (const d of p.all) if (d.view) assert.ok(d.view.mine == null || d.view.mine === i + 1);
  assert.equal(table.all.filter((d) => d.events.length).length, 1, 'an event is sent once');
});

night('four people grab the same seat at once: one gets it', async (n) => {
  const r = await Promise.all(['Ana', 'Ben', 'Cleo', 'Dov'].map((name) => n.post('/api/join', { seat: 0, name })));
  assert.equal(r.filter((x) => x.ok).length, 1); assert.equal(r.filter((x) => /already sitting/.test(x.error)).length, 3);
  const winner = r.find((x) => x.ok), name = ['Ana', 'Ben', 'Cleo', 'Dov'][r.indexOf(winner)];
  const twice = await n.post('/api/join', { seat: 0, name }); assert.equal(twice.token, winner.token, 'a double tap keeps the seat');
}, { GN_PING: '8000' });

night('two tabs share a seat, and joining again does not throw the other tab out', async (n) => {
  const { table } = await n.play('trouble'), a = await n.phone(0), b = await n.phone(0);
  assert.ok((await n.act(0, { type: 'done' }, table)).ok);
  await until(() => !a.last.view.yourMove && !b.last.view.yourMove, 'both tabs');
  await n.join(0, 'Ana', n.tokens[0]); await sleep(30); assert.equal(a.last.you, 0); assert.equal(b.last.you, 0);
  a.close(); await sleep(50); assert.equal(table.last.players[0].online, true);
});

night('a phone sleeps for a long time, wakes, and finds its hand', async (n) => {
  const { table, phones } = await n.play('trouble');
  phones[2].frozen = true; // the connection stays open, but nobody is home
  await until(() => !table.last.players[2].online, 'the seat to look asleep'); assert.ok(phones[2].closed);
  await sleep(500); assert.ok(phones.every((p, i) => i === 2 || !p.closed), 'phones that are awake stay connected'); assert.ok(!table.closed);
  const back = await n.phone(2); assert.equal(back.last.you, 2); assert.equal(back.last.view.mine, 'secret-of-seat-2');
  await until(() => table.last.players[2].online, 'the seat to be back');
});

night('the same person moves to another phone, and the old phone goes blind', async (n) => {
  const { table, phones } = await n.play('trouble'), old = n.tokens[1];
  assert.match((await n.post('/api/join', { seat: 1, name: 'Benny' })).error, /already sitting/);
  phones[1].frozen = true; await until(() => !table.last.players[1].online, 'the old phone to sleep');
  const r = await n.join(1, 'Ben'); assert.ok(r.ok); const fresh = await n.phone(1); assert.equal(fresh.last.view.mine, 'secret-of-seat-1');
  const stale = await n.phone(1, old); assert.equal(stale.last.view, null); assert.equal(stale.last.you, null);
  assert.match((await n.post('/api/act', { token: old, session: table.last.session.id, action: { type: 'done' } })).error, /no seat/);
});

night('a seat is freed during a game and somebody else takes it', async (n) => {
  const { table, phones } = await n.play('trouble');
  assert.ok((await n.host('free', { seat: 3 })).ok); await until(() => phones[3].last.you == null, 'the freed phone to know');
  assert.equal(phones[3].last.view, null);
  assert.match((await n.post('/api/join', { seat: 3, name: 'Eve', token: n.tokens[0] })).error, /between games/, 'nobody swaps seats during a game');
  assert.ok((await n.join(3, 'Eve')).ok); assert.equal((await n.phone(3)).last.view.mine, 'secret-of-seat-3');
  for (const [i, p] of phones.entries()) for (const j of [0, 1, 2, 3]) assert.equal(p.text.includes('secret-of-seat-' + j), i === j, `phone ${i} and secret ${j}`);
  assert.ok(!table.text.includes('secret-of')); for (const t of n.tokens) assert.ok(!table.text.includes(t));
});

night('refused and crashing robots neither spin nor block the others, and a person can take over', async (n) => {
  await n.join(0, 'Ana'); await n.phone(0); const table = await n.table();
  for (const seat of [1, 2, 3]) await n.host('bot', { seat, on: true });
  await n.host('start', { slug: 'trouble' });
  await until(() => table.last.view && !table.last.view.waiting.includes(1), 'the unlucky robot to get its move in');
  await until(() => /robot threw/.test(n.err), 'the crash to be reported'); await sleep(200); assert.equal(n.err.match(/Error: test: robot threw/g).length, 1, 'the same error is not printed for ever');
  assert.ok((await n.join(3, 'Dov')).ok); await until(() => !table.last.session.players[3].bot, 'the robot to stand up');
  assert.ok((await n.act(3, { type: 'done' }, table)).ok); assert.equal((await n.phone(3)).last.view.mine, 'secret-of-seat-3');
});

night('pause, restart during a reveal, and a table page that is closed', async (n) => {
  const { table } = await n.play('numbers'); for (const i of [0, 1, 2, 3]) await n.act(i, { type: 'pick', n: i + 1 }, table);
  await until(() => table.last.view.phase === 'reveal', 'the reveal'); await n.post('/api/pause', { token: n.tokens[0] });
  await until(() => table.last.session.paused, 'the pause'); const left = table.last.session.timer.left; await sleep(120);
  const again = await n.table(); assert.equal(again.last.session.timer.left, left); assert.equal(again.last.view.phase, 'reveal'); again.close();
  assert.match((await n.act(0, { type: 'pick', n: 1 }, table)).error, /paused/);
  await n.host('resume'); const old = table.last.session.id; await n.host('restart'); await until(() => table.last.session.id !== old, 'a new game');
  assert.equal(table.last.view.phase, 'pick'); assert.equal(table.last.session.paused, false); assert.deepEqual(table.last.history, []);
  assert.match((await n.post('/api/act', { token: n.tokens[0], session: old, action: { type: 'pick', n: 1 } })).error, /ended/);
  table.close(); const p = n.streams[0]; await until(() => p.last.session.paused, 'the game to wait for its table');
  const back = await n.table(); assert.equal(back.last.view.phase, 'pick'); assert.ok((await n.host('resume')).ok); await sleep(400); assert.equal(back.last.session.paused, false);
});

night('Play pressed twice starts one game', async (n) => {
  const { table } = await n.play(); await Promise.all([n.host('start', { slug: 'trouble' }), n.host('start', { slug: 'trouble' })]);
  await until(() => table.last.session, 'the game'); await sleep(50); assert.equal(new Set(table.all.map((d) => d.session && d.session.id).filter(Boolean)).size, 1);
});

night('a game that throws never stops the evening', async (n) => {
  const { table, phones } = await n.play('trouble');
  for (const a of [{ type: 'throw' }, { type: 'bad', part: 'table' }, { type: 'bad', part: 'phone' }, { type: 'bad', part: 'over' }]) assert.ok((await n.act(0, a, table)).error, JSON.stringify(a));
  assert.ok((await n.act(0, { type: 'later' }, table)).ok); await sleep(40);
  assert.ok((await n.act(1, { type: 'boom' }, table)).ok); await sleep(200);
  assert.equal(table.last.view.score, 0); assert.ok((await n.act(0, { type: 'done' }, table)).ok, 'people can still move');
  await until(() => !phones[0].last.view.yourMove, 'the phone to see it');
  fs.writeFileSync(path.join(n.games, 'trouble', 'meta.json'), '{"slug":'); // somebody edits the game while it is open
  assert.ok((await n.act(1, { type: 'done' }, table)).ok); assert.equal((await n.table()).last.session.title, 'Trouble');
});

night('the server is stopped and started again during a game', async (n) => {
  const { table } = await n.play('numbers'); await n.act(0, { type: 'pick', n: 5 }, table); const id = table.last.session.id, port = n.port;
  await n.stop('SIGHUP'); // closing the Terminal window
  await n.boot({ PORT: String(port) }); const t = await n.table(); assert.equal(t.last.session.id, id); assert.equal(t.last.session.paused, true); assert.ok(t.last.session.timer.left > 15000);
  assert.equal((await n.phone(0)).last.view.mine, 5); assert.equal((await n.phone(1)).last.view.mine, null);
  await sleep(200); await n.stop('SIGKILL'); await n.boot(); assert.equal((await n.table()).last.session.id, id);
});

test('damaged save files never stop the server', async () => {
  const n = new Night(); await n.boot(); await n.play('numbers'); await sleep(250); await n.stop(); const f = path.join(n.data, 'night.json'), good = fs.readFileSync(f, 'utf8'), d = JSON.parse(good);
  const only = (text) => { for (const x of fs.readdirSync(n.data)) fs.rmSync(path.join(n.data, x)); fs.writeFileSync(f, text); };
  try {
    for (const bad of ['', good.slice(0, good.length / 2), 'null', '[]', '7', JSON.stringify({ ...d, players: [null, 1, 'x', {}] }), JSON.stringify({ ...d, history: 'x' }), JSON.stringify({ ...d, history: [null, {}, { id: 1, result: null }] }),
      JSON.stringify({ ...d, session: { ...d.session, slug: undefined } }), JSON.stringify({ ...d, session: { ...d.session, slug: '../numbers' } }), JSON.stringify({ ...d, session: { ...d.session, state: null } }), JSON.stringify({ ...d, session: { ...d.session, players: null } }), JSON.stringify({ ...d, session: { ...d.session, players: [] } }), JSON.stringify({ ...d, session: 5 })]) {
      only(bad); await n.boot(); const t = await n.table(); assert.equal(t.last.players.length, 4); assert.ok(Array.isArray(t.last.history) && t.last.history.every((h) => h.result && h.players)); assert.ok((await n.post('/api/vote', { token: 'x' })).error); await n.stop();
    }
    // Cut off while writing: the copy from just before is used
    only(good.slice(0, 80)); fs.writeFileSync(path.join(n.data, 'night.old.json'), good); await n.boot();
    const t = await n.table(); assert.equal(t.last.session.id, d.session.id); assert.equal(t.last.players[0].name, 'Ana');
  } finally { await n.end(); }
});

night('a stuck connection is dropped instead of filling up memory', async (n) => {
  const { table } = await n.play('trouble');
  const stuck = net.connect(n.port, '127.0.0.1'); let closed = false; stuck.on('error', () => {}); stuck.on('close', () => (closed = true));
  stuck.write('GET /api/stream?role=host HTTP/1.1\r\nHost: localhost\r\n\r\n'); await sleep(50); stuck.pause();
  for (let i = 0; i < 30; i++) assert.ok((await n.act(0, { type: 'pad', n: 400000 + i }, table)).ok);
  await sleep(50); stuck.resume(); await until(() => closed, 'the stuck connection to be dropped'); assert.ok(!table.closed);
}, { GN_PING: '60000' });

night('junk requests are refused and secrets stay on the Mac', async (n) => {
  const { table } = await n.play('trouble');
  const raw = (text) => new Promise((ok) => { let s = ''; const c = net.connect(n.port, '127.0.0.1', () => c.end(text)); c.on('data', (d) => (s += d)); c.on('error', () => ok(s)); c.on('close', () => ok(s)); });
  for (const u of ['//', '//:x', 'http://[', '/%', '/games/%zz', '/public/' + 'a'.repeat(5000)]) await raw(`GET ${u} HTTP/1.1\r\nHost: x\r\nConnection: close\r\n\r\n`);
  await raw('nonsense\r\n\r\n'); await raw('POST /api/act HTTP/1.1\r\nHost: x\r\nContent-Type: application/json\r\nContent-Length: 900\r\n\r\n{"a"');
  for (const b of ['', '{', 'null', '7', '[]', '"x"', '[' .repeat(50000), 'x'.repeat(300000)]) for (const u of ['/api/join', '/api/act', '/api/host']) { const r = await n.req('POST', u, b).catch(() => ({ code: 400 })); assert.ok(r.code < 500, u + ' ' + b.slice(0, 9)); }
  for (const seat of ['length', 'map', '__proto__', -1, 4, 1.5, null, [], {}, '0']) { for (const cmd of ['free', 'bot']) assert.ok((await n.host(cmd, { seat, on: true })).error, cmd + ' ' + seat); assert.ok((await n.post('/api/join', { seat, name: 'Zed' })).error, 'join ' + seat); }
  for (const action of [null, 7, [], {}, { type: 5 }, { type: '__proto__' }]) assert.ok((await n.act(0, action, table)).error);
  assert.ok((await n.post('/api/vote', { token: n.tokens[0], slug: '../fixtures/numbers' })).error);
  for (const token of [null, undefined, '', [], {}, 0]) assert.ok((await n.post('/api/act', { token, session: table.last.session.id, action: { type: 'done' } })).error);
  for (const f of ['game.js', 'GAME.JS', 'Test.js', 'test.js', 'spec.json', 'SPEC.json', 'EDITS.json']) { fs.writeFileSync(path.join(n.games, 'numbers', f.toLowerCase()), 'x'); assert.equal((await n.req('GET', '/games/numbers/' + f)).code, 404, f); }
  for (const headers of [{ Host: '192.168.1.5:4040' }, { Host: 'evil.example' }]) { assert.equal((await n.req('POST', '/api/host', { cmd: 'quit' }, headers)).code, 403); assert.equal((await n.req('GET', '/api/stream?role=host', undefined, headers)).code, 403); assert.equal((await n.req('GET', '/', undefined, headers)).code, 302); }
  assert.ok(table.last.session); assert.ok(!table.closed);
});

night('votes leave with the person', async (n) => {
  const { table } = await n.play(); for (const i of [0, 1]) await n.post('/api/vote', { token: n.tokens[i], slug: 'numbers' });
  await until(() => table.last.players[0].vote && table.last.players[1].vote, 'the votes'); await n.host('free', { seat: 0 }); await n.post('/api/leave', { token: n.tokens[1] }); await until(() => !table.last.players[1].joined, 'both to leave');
  assert.deepEqual(table.last.players.map((p) => p.vote), [null, null, null, null]);
});

test('starting twice points to the night that is already on; a stranger on the port is stepped around', async () => {
  const a = new Night(), b = new Night(), c = new Night(), other = net.createServer((s) => s.on('error', () => {}).destroy());
  try {
    await a.boot(); await b.boot({ PORT: '', GN_FIRST_PORT: String(a.port) }).then(() => assert.fail('a second night was started'), () => {});
    assert.equal(await b.ended, 0); assert.match(b.out, /already on/);
    await new Promise((ok) => other.listen(0, '0.0.0.0', ok)); await c.boot({ PORT: '', GN_FIRST_PORT: String(other.address().port) }); assert.ok(c.port > other.address().port);
  } finally { other.close(); await a.end(); await b.end().catch(() => {}); await c.end().catch(() => {}); }
});

night('the join address follows the Mac to another Wi-Fi', async (n) => {
  fs.writeFileSync(path.join(n.data, 'ip'), '192.168.1.5'); await n.stop();
  const fake = path.join(n.data, 'fake-wifi.js'); fs.writeFileSync(fake, `require('os').networkInterfaces = () => ({ en0: [{ family: 'IPv4', address: require('fs').readFileSync(${JSON.stringify(path.join(n.data, 'ip'))}, 'utf8') }] });`);
  await n.boot({ NODE_OPTIONS: '--require ' + fake }); const t = await n.table(); assert.match(t.last.url, /192\.168\.1\.5/);
  fs.writeFileSync(path.join(n.data, 'ip'), '10.0.0.9'); await until(() => /10\.0\.0\.9/.test(t.last.url), 'the new address');
});
