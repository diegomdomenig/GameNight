'use strict';
const { test, before, after } = require('node:test'), assert = require('node:assert').strict;
const { spawn } = require('child_process'), http = require('http'), fs = require('fs'), os = require('os'), path = require('path');
const root = path.join(__dirname, '..'), data = fs.mkdtempSync(path.join(os.tmpdir(), 'gn-test-'));
let srv, port;
const boot = () => new Promise((ok) => { srv = spawn(process.execPath, [path.join(root, 'server.js')], { env: { ...process.env, PORT: '0', GN_DATA: data, GN_GAMES: path.join(__dirname, 'fixtures') }, stdio: ['ignore', 'ignore', 'inherit', 'ipc'] }); srv.once('message', (m) => { port = m.port; ok(); }); });
const stop = () => new Promise((ok) => { srv.once('exit', ok); srv.kill(); });
const req = (method, url, body, headers = {}) => new Promise((ok, no) => { const r = http.request({ host: '127.0.0.1', port, path: url, method, headers: { ...(body ? { 'Content-Type': 'application/json' } : {}), ...headers } }, (res) => { let s = ''; res.on('data', (c) => (s += c)); res.on('end', () => ok({ code: res.statusCode, text: s, json: () => JSON.parse(s) })); }); r.on('error', no); r.end(body && JSON.stringify(body)); });
const post = async (url, body, headers) => (await req('POST', url, body, headers)).json();
const first = (query) => new Promise((ok, no) => { const r = http.get({ host: '127.0.0.1', port, path: '/api/stream?' + query }, (res) => { let s = ''; res.on('data', (c) => { s += c; const m = s.match(/^data: (.*)\n\n/); if (m) { ok(JSON.parse(m[1])); r.destroy(); } }); }); r.on('error', (e) => { if (e.code !== 'ECONNRESET') no(e); }); });
const tok = [];
before(boot); after(async () => { await stop(); fs.rmSync(data, { recursive: true, force: true }); });

test('a game cannot start until all seats are filled', async () => { assert.match((await post('/api/host', { cmd: 'start', slug: 'numbers' })).error, /Every seat/); });
test('four people join, with distinct names', async () => {
  for (const [seat, name] of ['Ana', 'Ben', 'Cleo'].entries()) tok.push((await post('/api/join', { seat, name })).token);
  assert.match((await post('/api/join', { seat: 3, name: 'ana' })).error, /taken/);
  assert.match((await post('/api/join', { seat: 3, name: '  ' })).error, /name/);
  tok.push((await post('/api/join', { seat: 3, name: '<b>Dov</b>' })).token);
  const d = await first('role=host'); assert.equal(d.players[3].name, 'bDov/b'); assert.ok(!JSON.stringify(d).includes(tok[0]), 'tokens never reach the table');
});
test('the shelf lists games and phones can vote', async () => { await post('/api/vote', { token: tok[1], slug: 'numbers' }); const d = await first('role=host'); assert.equal(d.games[0].slug, 'numbers'); assert.ok(d.games[0].ready); assert.equal(d.players[1].vote, 'numbers'); });
test('only this Mac may control the table', async () => { assert.equal((await req('POST', '/api/host', { cmd: 'quit' }, { Host: 'evil.example' })).code, 403); assert.equal((await req('GET', '/api/stream?role=host', null, { Host: 'evil.example' })).code, 403); });
test('secrets reach only their owner, even after rejoining', async () => {
  assert.ok((await post('/api/host', { cmd: 'start', slug: 'numbers' })).ok);
  const id = (await first('role=host')).session.id;
  assert.ok((await post('/api/act', { token: tok[0], session: id, action: { type: 'pick', n: 4 } })).ok);
  assert.match((await post('/api/act', { token: tok[0], session: id, action: { type: 'pick', n: 5 } })).error, /already/);
  assert.match((await post('/api/act', { token: 'nope', session: id, action: { type: 'pick', n: 5 } })).error, /no seat/);
  assert.equal((await first('role=phone&token=' + tok[0])).view.mine, 4);
  assert.equal((await first('role=phone&token=' + tok[1])).view.mine, null);
  assert.equal((await first('role=phone&token=wrong')).view, null);
  assert.equal((await first('role=host')).view.picks, null);
});
test('a game survives a server restart, paused', async () => {
  await stop(); await boot();
  const d = await first('role=host'); assert.equal(d.session.paused, true); assert.equal(d.session.slug, 'numbers');
  assert.equal((await first('role=phone&token=' + tok[0])).view.mine, 4);
  assert.ok((await post('/api/host', { cmd: 'resume' })).ok);
});
test('files outside the public folders stay private', async () => {
  for (const u of ['/server.js', '/.data/night.json', '/public/../server.js', '/public/%2e%2e/server.js', '/games/../server.js', '/games/numbers/SPEC.json', '/games/.x/a.js']) assert.equal((await req('GET', u)).code, 404, u);
  assert.equal((await req('POST', '/api/constructor', {})).code, 404); assert.equal((await req('POST', '/api/join', null)).code, 400);
});
test('the QR code is drawn', async () => { assert.match((await req('GET', '/api/qr.svg')).text, /<svg/); });
test('a film is sent whole or in pieces', async () => {
  const f = path.join(__dirname, 'fixtures', 'numbers', 'howto.mp4'); fs.writeFileSync(f, '0123456789');
  try {
    const url = '/games/numbers/howto.mp4', get = (range) => req('GET', url, null, range ? { Range: range } : {});
    let r = await get(); assert.equal(r.code, 200); assert.equal(r.text, '0123456789');
    r = await get('bytes=0-1'); assert.equal(r.code, 206); assert.equal(r.text, '01');
    assert.equal((await get('bytes=7-')).text, '789'); assert.equal((await get('bytes=-3')).text, '789'); assert.equal((await get('bytes=5-99')).text, '56789'); assert.equal((await get('bytes=50-')).code, 416);
    assert.equal((await first('role=host')).session.film, true);
  } finally { fs.unlinkSync(f); }
  assert.equal((await req('GET', '/games/numbers/howto.mp4')).code, 404);
});
