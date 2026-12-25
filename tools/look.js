'use strict';
// node tools/look.js <file inside the project: .svg or .html> <out.png> [width=1000] [height=1000]
// Takes a picture of a drawing. An .html file may import '/games/<slug>/art.js' and '/public/client.js'.
const http = require('http'), fs = require('fs'), path = require('path');
const { lock, launch, sleep } = require('./browser');
const [file, out, w = 1000, h = 1000] = process.argv.slice(2), ROOT = path.join(__dirname, '..');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.json': 'application/json', '.png': 'image/png' };
(async () => {
  const srv = http.createServer((q, r) => { const f = path.normalize(path.join(ROOT, decodeURIComponent(new URL(q.url, 'http://x').pathname))); if (!f.startsWith(ROOT) || !fs.existsSync(f) || !fs.statSync(f).isFile()) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'Content-Type': TYPES[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r); });
  await new Promise((ok) => srv.listen(0, '127.0.0.1', ok)); await lock(true);
  const b = await launch(), p = await b.newPage(); p.on('pageerror', (e) => console.log('script error:', e.message)); p.on('console', (m) => m.type() === 'error' && console.log('console:', m.text()));
  await p.setViewport({ width: Number(w), height: Number(h) });
  await p.goto(`http://127.0.0.1:${srv.address().port}/${path.relative(ROOT, path.resolve(file))}`, { waitUntil: 'load' }); await sleep(500);
  fs.mkdirSync(path.dirname(path.resolve(out)), { recursive: true }); await p.screenshot({ path: out }); await b.close(); srv.close(); console.log('Saved ' + out); process.exit(0);
})().catch((e) => { console.error(e.message); process.exit(1); });
