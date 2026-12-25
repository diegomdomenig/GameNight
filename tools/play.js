'use strict';
// node tools/play.js <slug> [--mode=bot|tap] [--size=1440x900] [--speed=6] [--seconds=60]
// Plays a real game in a real browser (one table, four phones) and saves pictures of every phase in .shots/<slug>/.
//   bot: the game's robots choose moves, so all phases are seen quickly.
//   tap: random real taps on real buttons, proving that people can play it through the screens alone.
const { spawn } = require('child_process');
const fs = require('fs'), os = require('os'), path = require('path');
const { lock, launch, sleep } = require('./browser');
const games = require('../lib/games');
const { makeRng } = require('../lib/session');
const slug = process.argv[2], opt = (k, d) => { const a = process.argv.find((x) => x.startsWith(`--${k}=`)); return a ? a.split('=')[1] : d; };
const MODE = opt('mode', 'bot'), [W, H] = opt('size', '1440x900').split('x').map(Number), SPEED = Number(opt('speed', MODE === 'tap' ? 10 : 4)), SECONDS = Number(opt('seconds', 60));
const OUT = path.join(__dirname, '..', '.shots', opt('out', slug)); // --out=name keeps two runs of one game apart
(async () => {
  const { game, problems } = games.check(slug);
  if (problems.length) { console.error('Not ready: ' + problems.join(', ')); process.exit(1); }
  await lock();
  fs.rmSync(OUT, { recursive: true, force: true }); fs.mkdirSync(OUT, { recursive: true });
  const dataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'gn-'));
  const srv = spawn(process.execPath, [path.join(__dirname, '..', 'server.js')], { env: { ...process.env, PORT: '0', GN_DATA: dataDir, GN_TEST: '1', GN_SPEED: String(SPEED) }, stdio: ['ignore', 'ignore', 'pipe', 'ipc'] });
  const problemsSeen = new Map(), note = (m) => problemsSeen.set(m, (problemsSeen.get(m) || 0) + 1);
  srv.stderr.on('data', (d) => note('server: ' + String(d).slice(0, 700)));
  const { port } = await new Promise((r) => srv.once('message', r)), base = `http://localhost:${port}`;
  const browser = await launch();
  const quit = async (code) => { await browser.close().catch(() => {}); if (srv.exitCode == null) { const gone = new Promise((r) => srv.once('exit', r)); srv.kill(); await Promise.race([gone, sleep(3000)]); } try { fs.rmSync(dataDir, { recursive: true, force: true, maxRetries: 3 }); } catch {} process.exit(code); };
  process.on('SIGTERM', () => quit(1)); process.on('SIGINT', () => quit(1));
  try {
    const watch = (page, who) => { page.on('pageerror', (e) => note(`${who} script error: ${String(e.stack || e.message || e).slice(0, 500)}`)); page.on('console', (m) => { if (m.type() === 'error') note(`${who} console: ${m.text().slice(0, 400)}`); }); };
    const open = async (who, w, h, url, mobile) => { const c = await browser.createBrowserContext(), p = await c.newPage(); watch(p, who); await p.setViewport({ width: w, height: h, isMobile: !!mobile, hasTouch: !!mobile, deviceScaleFactor: 1 }); await p.goto(base + url, { waitUntil: 'load' }); return p; };
    const table = await open('table', W, H, '/'), names = ['Ana', 'Ben', 'Cleo', 'Dov'], sizes = [[390, 844], [360, 640], [430, 932], [390, 664]];
    const phones = await Promise.all(names.map((n, i) => open('phone', ...sizes[i], '/join', true)));
    for (const [i, p] of phones.entries()) { await p.waitForSelector('#pick button'); await p.type('#name', names[i]); await p.evaluate((k) => document.querySelectorAll('#pick button')[k].click(), i); await p.waitForFunction('window.gn.data && window.gn.data.you != null'); }
    await sleep(200); await table.screenshot({ path: path.join(OUT, '00-shelf.png') });
    const started = await table.evaluate((s) => fetch('/api/host', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ cmd: 'start', slug: s }) }).then((r) => r.json()), slug);
    if (started.error) throw new Error(started.error);
    const rng = makeRng({ s: Number(opt('seed', 5)) }), seen = {}, t0 = Date.now(); let n = 0, moves = 0, over = false, last = '', lastChange = Date.now();
    const audit = async (page, who, phase) => {
      const bad = await page.evaluate((phone) => {
        const out = [], st = document.querySelector('#stage'), W = innerWidth; if (!st) return out;
        if (st.scrollWidth > st.clientWidth + 1) out.push(`content is ${st.scrollWidth - st.clientWidth}px too wide`);
        if (!phone && st.scrollHeight > st.clientHeight + 1) out.push(`content is ${st.scrollHeight - st.clientHeight}px taller than the table`);
        for (const e of st.querySelectorAll('*')) { const r = e.getBoundingClientRect(); if (!r.width || !r.height) continue; const cs = getComputedStyle(e);
          const own = [...e.childNodes].some((c) => c.nodeType === 3 && c.textContent.trim());
          if (own && !(e instanceof SVGElement) && parseFloat(cs.fontSize) < (phone ? 13 : 14)) out.push(`tiny text ${cs.fontSize}: "${e.textContent.trim().slice(0, 30)}"`);
          if (own && !(e instanceof SVGElement) && cs.overflow !== 'visible' && e.scrollWidth > e.clientWidth + 1) out.push(`cut-off text: "${e.textContent.trim().slice(0, 40)}"`);
          if (phone && e.tagName === 'BUTTON' && !e.disabled && (r.height < 40 || r.width < 36)) out.push(`small button ${Math.round(r.width)}x${Math.round(r.height)}: "${e.textContent.trim().slice(0, 30)}"`); }
        return [...new Set(out)].slice(0, 6);
      }, who === 'phone');
      bad.forEach((b) => note(`${who} layout in ${phase}: ${b}`));
    };
    while (Date.now() - t0 < SECONDS * 1000) {
      const st = await table.evaluate(() => { const d = window.gn.data; return d && d.session ? { phase: d.view.phase, waiting: d.view.waiting, over: d.session.over } : null; });
      if (!st) { await sleep(80); continue; }
      const phase = st.over ? 'over' : st.phase; seen[phase] = (seen[phase] || 0) + (phase === last ? 0 : 1);
      if (phase !== last) lastChange = Date.now();
      if (phase !== last) { last = phase;
        if (seen[phase] <= 2) { await sleep(phase === 'over' ? 2900 : 450); const k = String(++n).padStart(2, '0') + '-' + phase.replace(/\W+/g, '-');
          await table.screenshot({ path: path.join(OUT, k + '-table.png') }); await audit(table, 'table', phase);
          const need = st.waiting[0] ?? 0, other = [0, 1, 2, 3].find((i) => !st.waiting.includes(i)) ?? (need + 1) % 4;
          for (const i of [need, other]) { await phones[i].screenshot({ path: path.join(OUT, `${k}-phone${i + 1}.png`) }); await audit(phones[i], 'phone', phase); } } }
      if (st.over) { over = true; break; }
      // A phase already pictured twice, with nobody needed: let its timer run out now instead of sitting through it
      if (seen[phase] > 2 && !st.waiting.length && Date.now() - lastChange > (MODE === 'tap' ? 600 : 150)) { await table.evaluate(() => fetch('/api/host', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{"cmd":"skip"}' })); lastChange = Date.now(); await sleep(60); continue; }
      if (MODE === 'tap') {
        for (const p of phones) { const el = await p.evaluateHandle((r) => { const b = [...document.querySelectorAll('#root button, #root [data-tap], #root input[type=range]')].filter((e) => !e.disabled && e.getBoundingClientRect().width); return b[Math.floor(r * b.length)] || null; }, rng.float());
          const e = el.asElement();
          // Drawing with a finger: press and hold the big button first if there is one, then draw a line on the canvas
          const pad = rng.float() < 0.5 && await p.evaluate(() => { const c = document.querySelector('#root canvas'), r = c && c.getBoundingClientRect(); return r && r.width > 60 && r.height > 60 ? { x: r.x, y: r.y, w: r.width, h: r.height } : null; });
          if (pad) { try {
            if (e && rng.float() < 0.3) { const b = await e.boundingBox(); if (b) { await p.touchscreen.touchStart(b.x + b.width / 2, b.y + b.height / 2); await sleep(500); await p.touchscreen.touchEnd(); } }
            const at = () => [pad.x + pad.w * (0.15 + 0.7 * rng.float()), pad.y + pad.h * (0.15 + 0.7 * rng.float())];
            await p.touchscreen.touchStart(...at()); for (let k = 0; k < 4; k++) await p.touchscreen.touchMove(...at()); await p.touchscreen.touchEnd(); moves++;
          } catch {} continue; }
          if (!e) continue;
          try { if (await e.evaluate((x) => x.type === 'range')) await e.evaluate((x, r) => { x.value = Number(x.min || 0) + Math.round(r * (Number(x.max || 100) - Number(x.min || 0))); x.dispatchEvent(new Event('input', { bubbles: true })); x.dispatchEvent(new Event('change', { bubbles: true })); }, rng.float()); else await e.tap(); moves++; } catch {} }
        await sleep(30);
      } else {
        let did = false;
        for (const i of rng.shuffle(st.waiting)) { const view = await phones[i].evaluate(() => window.gn.data.view); const move = view && view.yourMove && game.bot(view, i, rng); if (!move) continue;
          await phones[i].evaluate((a) => fetch('/api/act', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ token: localStorage.getItem('gn-token'), session: window.gn.data.session.id, action: a }) }), move); moves++; did = true; break; }
        await sleep(did ? 90 : 60);
      }
    }
    console.log(`${over ? 'FINISHED' : 'STOPPED after ' + SECONDS + 's'} ${slug} (${MODE}): ${moves} moves. Phases: ${Object.entries(seen).map(([k, v]) => k + ' x' + v).join(', ')}`);
    console.log(problemsSeen.size ? 'PROBLEMS:\n' + [...problemsSeen].map(([m, c]) => ` - ${m}${c > 1 ? ` (x${c})` : ''}`).join('\n') : 'No problems found.');
    console.log('Pictures: ' + OUT); await quit(over && ![...problemsSeen.keys()].some((k) => /error|server|console/.test(k)) ? 0 : 1);
  } catch (e) { console.error('FAILED', e.message, [...problemsSeen.keys()].join('\n')); await quit(1); }
})();
