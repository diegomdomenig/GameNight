'use strict';
// Test helpers: a real server in its own process, with pretend phones and a pretend table that behave like client.js
const { spawn } = require('child_process'), http = require('http'), fs = require('fs'), os = require('os'), path = require('path');
const root = path.join(__dirname, '..'), sleep = (ms) => new Promise((ok) => setTimeout(ok, ms));
async function until(check, what, ms = 4000) { for (const t0 = Date.now(); ;) { const v = await check(); if (v) return v; if (Date.now() - t0 > ms) throw new Error('Waited too long for: ' + what); await sleep(10); } }

function gamesFolder() { // the two pretend games side by side
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'gn-games-')), numbers = path.join(__dirname, 'fixtures', 'numbers');
  for (const slug of ['numbers', 'trouble']) fs.cpSync(numbers, path.join(dir, slug), { recursive: true });
  fs.copyFileSync(path.join(__dirname, 'trouble', 'game.js'), path.join(dir, 'trouble', 'game.js'));
  const meta = JSON.parse(fs.readFileSync(path.join(numbers, 'meta.json'), 'utf8'));
  fs.writeFileSync(path.join(dir, 'trouble', 'meta.json'), JSON.stringify({ ...meta, slug: 'trouble', title: 'Trouble', order: 2 }));
  return dir;
}

class Night {
  constructor(env = {}) { this.data = fs.mkdtempSync(path.join(os.tmpdir(), 'gn-data-')); this.games = gamesFolder(); this.env = env; this.streams = []; this.tokens = []; this.err = ''; this.out = ''; }
  async boot(env = {}) {
    this.srv = spawn(process.execPath, [path.join(root, 'server.js')], { env: { ...process.env, PORT: '0', GN_PING: '100', GN_BOT_MS: '15', GN_DATA: this.data, GN_GAMES: this.games, ...this.env, ...env }, stdio: ['ignore', 'pipe', 'pipe', 'ipc'] });
    const srv = this.srv; srv.stderr.on('data', (d) => (this.err += d)); srv.stdout.on('data', (d) => (this.out += d));
    this.ended = new Promise((ok) => srv.once('exit', (code) => ok(code)));
    this.port = await new Promise((ok, no) => { srv.once('message', (m) => ok(m.port)); srv.once('exit', () => no(new Error('The server did not start: ' + this.err))); });
    return this;
  }
  async stop(signal) { for (const s of this.streams) s.close(); this.streams = []; this.srv.kill(signal); await this.ended; }
  async end() { await this.stop('SIGKILL'); fs.rmSync(this.data, { recursive: true, force: true }); fs.rmSync(this.games, { recursive: true, force: true }); }
  req(method, url, body, headers = {}) {
    return new Promise((ok, no) => { const r = http.request({ host: '127.0.0.1', port: this.port, path: url, method, headers: { ...(body === undefined ? {} : { 'Content-Type': 'application/json' }), ...headers } }, (res) => { let s = ''; res.on('data', (c) => (s += c)); res.on('end', () => ok({ code: res.statusCode, text: s })); }); r.on('error', no); r.end(body === undefined ? undefined : typeof body === 'string' ? body : JSON.stringify(body)); });
  }
  async post(url, body) { return JSON.parse((await this.req('POST', url, body)).text); }
  host(cmd, more) { return this.post('/api/host', { cmd, ...more }); }
  async join(seat, name, token) { const r = await this.post('/api/join', { seat, name, token }); if (r.token) this.tokens[seat] = r.token; return r; }
  stream(query) {
    const s = { all: [], text: '', last: null, frozen: false, closed: false, close: () => r.destroy() };
    const r = http.get({ host: '127.0.0.1', port: this.port, path: '/api/stream?' + query }, (res) => {
      let buf = ''; res.setEncoding('utf8');
      res.on('data', (c) => { buf += c; for (let i; (i = buf.indexOf('\n\n')) >= 0; buf = buf.slice(i + 2)) {
        const data = (buf.slice(0, i).match(/^data: (.*)$/m) || [])[1];
        if (/^event: ping/m.test(buf.slice(0, i))) { if (!s.frozen) this.post('/api/alive', { stream: data }).catch(() => {}); }
        else if (data) { s.last = JSON.parse(data); s.all.push(s.last); s.text += data; }
      } });
      res.on('close', () => (s.closed = true)); res.on('error', () => {});
    });
    r.on('error', () => (s.closed = true)); r.on('close', () => (s.closed = true));
    this.streams.push(s); return s;
  }
  async table() { const s = this.stream('role=host'); await until(() => s.last, 'the table'); return s; }
  async phone(seat, token = this.tokens[seat]) { const s = this.stream('role=phone&token=' + token); await until(() => s.last, 'a phone'); return s; }
  // Four people with phones, a table, and a game
  async play(slug) {
    const names = ['Ana', 'Ben', 'Cleo', 'Dov'], phones = [];
    for (const i of [0, 1, 2, 3]) { await this.join(i, names[i]); phones.push(await this.phone(i)); }
    const table = await this.table(); if (slug) { const r = await this.host('start', { slug }); if (r.error) throw new Error(r.error); await until(() => table.last.session, 'the game'); }
    return { table, phones };
  }
  act(seat, action, table) { return this.post('/api/act', { token: this.tokens[seat], session: table.last.session.id, action }); }
}
module.exports = { Night, sleep, until, root };
