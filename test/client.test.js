'use strict';
// The part of client.js that keeps a phone connected, with a pretend browser around it
const { test, mock } = require('node:test'), assert = require('node:assert').strict, path = require('path'), { pathToFileURL } = require('url');
const on = {}, listenTo = (name, fn) => (on[name] = on[name] || []).push(fn), fire = (name) => (on[name] || []).forEach((fn) => fn());
const made = [], posts = [];
class FakeSource { constructor(url) { this.url = url; this.readyState = 0; this.on = {}; made.push(this); } addEventListener(n, fn) { this.on[n] = fn; } close() { this.readyState = 2; }
  open() { this.readyState = 1; } data(d) { this.onmessage({ data: JSON.stringify(d) }); } ping(id) { this.on.ping({ data: id }); } }
Object.assign(globalThis, { document: { visibilityState: 'visible', addEventListener: listenTo }, addEventListener: listenTo, EventSource: FakeSource, fetch: async (url, o) => { posts.push([url, JSON.parse(o.body)]); return { json: async () => ({ ok: true }) }; } });
const last = () => made[made.length - 1];

test('a phone answers pings, notices silence, and reconnects when it wakes', async () => {
  const { listen, post } = await import(pathToFileURL(path.join(__dirname, '..', 'public', 'client.js')));
  mock.timers.enable({ apis: ['setInterval', 'Date'] });
  let status = null, got = null, token = 'a';
  const line = listen(() => '/s?token=' + token, (d) => (got = d), (ok) => (status = ok));
  last().open(); last().data({ n: 1 }); assert.deepEqual([got, status], [{ n: 1 }, true]);
  last().ping('stream-7'); assert.deepEqual(posts.pop(), ['/api/alive', { stream: 'stream-7' }]);
  fire('visibilitychange'); fire('pageshow'); assert.equal(made.length, 1, 'a healthy connection is left alone');
  mock.timers.tick(24000); assert.equal(made.length, 2, 'silence means a dead connection'); assert.equal(status, false); assert.equal(made[0].readyState, 2);
  last().open(); last().data({ n: 2 }); assert.equal(status, true);
  mock.timers.setTime(Date.now() + 600000); fire('visibilitychange'); fire('pageshow'); assert.equal(made.length, 3, 'waking up reconnects at once, and only once');
  last().open(); last().data({ n: 3 }); last().readyState = 0; last().onerror(); assert.equal(status, false); fire('visibilitychange'); assert.equal(made.length, 4, 'no waiting after an error');
  token = 'b'; line.reopen(); assert.equal(last().url, '/s?token=b', 'a new seat is used at once');
  line.stop(); mock.timers.tick(60000); assert.equal(made.length, 5); mock.timers.reset();
  globalThis.fetch = async () => { throw new Error('offline'); }; assert.match((await post('/x', {})).error, /did not answer/);
});
