'use strict';
// Makes the how-to-play film of a game: games/<slug>/howto.mp4, from games/<slug>/lesson/{plays.cjs,lesson.js,lesson.css}.
//   node tools/video/make.js <slug> --check              times and problems only, with one small picture per beat: .shots/<slug>-lesson/sheet-N.jpg
//        add --chapter=3 or --chapter=3,4 to check only these chapters (much quicker)
//   node tools/video/make.js <slug> --at=12.5,14,31      large pictures at these seconds: .shots/<slug>-lesson/at-12.5.jpg
//   node tools/video/make.js <slug>                      the whole film
// The voice is Kokoro (free, runs on this Mac). GN_VOICE is a folder with kokoro-v1.0.int8.onnx, voices-v1.0.bin and a Python "venv" with kokoro-onnx and soundfile.
const fs = require('fs'), os = require('os'), path = require('path'), http = require('http'), crypto = require('crypto');
const { spawn, spawnSync } = require('child_process'), { pathToFileURL } = require('url');
const { launch, sleep } = require('../browser'), plays = require('./plays');
const ROOT = path.join(__dirname, '..', '..'), slug = process.argv[2], opt = (k) => { const a = process.argv.find((x) => x === '--' + k || x.startsWith(`--${k}=`)); return a ? a.split('=')[1] || true : null; };
const VOICE = process.env.GN_VOICE || path.join(os.homedir(), '.game-night-voice'), FPS = 30, W = 1920, H = 1080;
const OUT = path.join(ROOT, '.shots', slug + '-lesson'), SAY = path.join(ROOT, '.shots', 'voice');
// narrator and the four players
const VOICES = { narrator: ['af_heart', 'en-us', 0.98], Ana: ['af_bella', 'en-us', 1.04], Ben: ['am_michael', 'en-us', 1.04], Cleo: ['bf_emma', 'en-gb', 1.04], Dov: ['bm_fable', 'en-gb', 1.04] };
const NAMES = ['Ana', 'Ben', 'Cleo', 'Dov'];
const seconds = (f) => { const b = fs.readFileSync(f), at = b.indexOf('data'), rate = b.readUInt32LE(24), align = b.readUInt16LE(32); return (b.length - at - 8) / align / rate; };

async function plan(lesson) {
  const beats = [], jobs = [], chapters = []; let i = 0;
  lesson.chapters.forEach((c, n) => { chapters.push({ title: c.title, kicker: c.kicker, card: c.card === false ? 0 : c.card || (n ? 1700 : 0) }); for (const b of c.beats) {
    const by = typeof b.by === 'number' ? NAMES[b.by] : b.by || null, lines = [], marks = [];
    if (by && !NAMES.includes(by)) throw new Error(`Beat ${i + 1}: nobody is called ${by}`);
    for (const raw of String(b.say || '').match(/[^.!?…]+[.!?…]+["”’]?(?:\s*\{\w+\})*|[^.!?…]+$/g) || []) {
      const text = raw.replace(/\{\w+\}/g, '').replace(/\s+/g, ' ').trim(), mine = [...raw.matchAll(/\{(\w+)\}/g)].map((m) => ({ name: m[1], at: raw.slice(0, m.index).replace(/\{\w+\}/g, '').trim().length / Math.max(1, text.length) }));
      if (!text) { marks.push(...mine.map((m) => ({ ...m, line: Math.max(0, lines.length - 1), at: 1 }))); continue; }
      let spoken = text; for (const [a, z] of Object.entries(lesson.pronounce || {})) spoken = spoken.replaceAll(a, z);
      const [voice, lang, speed] = VOICES[by || 'narrator'], file = path.join(SAY, crypto.createHash('sha1').update(JSON.stringify([voice, lang, speed, spoken])).digest('hex').slice(0, 20) + '.wav');
      if (!fs.existsSync(file) && !jobs.some((j) => j.file === file)) jobs.push({ voice, lang, speed, text: spoken, file });
      mine.forEach((m) => marks.push({ ...m, line: lines.length })); lines.push({ text, file });
    }
    for (const m of marks) if (!b.on || !b.on[m.name]) throw new Error(`Beat ${i + 1}: the mark {${m.name}} has no action in "on"`);
    beats.push({ i: i++, chapterNo: n, by, lines, marks, lead: b.lead ?? 120, gap: b.gap ?? 420, hold: b.hold || 0 }); } });
  fs.mkdirSync(SAY, { recursive: true });
  if (jobs.length) { const free = await turn('voice', 1); if (!fs.existsSync(path.join(VOICE, 'venv'))) throw new Error('No voice found. Set GN_VOICE, see the top of tools/video/make.js'); console.log(`Speaking ${jobs.length} new sentences…`); const r = spawnSync(path.join(VOICE, 'venv/bin/python'), [path.join(__dirname, 'speak.py')], { input: JSON.stringify(jobs), env: { ...process.env, GN_VOICE: VOICE }, stdio: ['pipe', 'inherit', 'pipe'] }); if (r.status) throw new Error('The voice failed: ' + String(r.stderr).slice(-900)); free(); }
  let t = 0, chapter = -1;
  for (const b of beats) {
    if (b.chapterNo !== chapter) { chapter = b.chapterNo; const c = chapters[chapter]; c.start = t; t += c.card; }
    b.start = t; let u = t + b.lead; b.lines.forEach((l, k) => { l.start = u; u += seconds(l.file) * 1000; l.end = u; l.last = k === b.lines.length - 1; if (!l.last) u += 230; });
    b.marks = b.marks.map((m) => { const l = b.lines[m.line]; return { name: m.name, t: l ? l.start + (l.end - l.start) * m.at : b.start }; });
    t = Math.max(b.lines.length ? u + b.gap : t, b.start + b.hold); b.end = t;
  }
  return { beats, chapters, length: t + 900 };
}

const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png' };
const serve = () => new Promise((ok) => { const srv = http.createServer((q, r) => { let p = new URL(q.url, 'http://x').pathname; p = p === '/' ? '/public/host.html' : p === '/join' ? '/public/phone.html' : p === '/api/qr.svg' ? '/none' : p; const f = path.join(ROOT, p);
  if (!/^\/(public|games|tools\/video)\//.test(p) || p.includes('..') || !TYPES[path.extname(f)] || !fs.existsSync(f)) { r.writeHead(p === '/favicon.ico' ? 204 : 404); return r.end(); } r.writeHead(200, { 'Content-Type': TYPES[path.extname(f)] + (/svg|png/.test(f) ? '' : '; charset=utf-8') }); fs.createReadStream(f).pipe(r); }); srv.listen(0, '127.0.0.1', () => ok(srv)); });

// One film at a time on this Mac, first come, first served; quick checks: two at a time
async function turn(name, slots) { const q = path.join(os.tmpdir(), 'gamenight-film-' + name); fs.mkdirSync(q, { recursive: true }); const me = path.join(q, `${Date.now()}-${process.pid}`); fs.writeFileSync(me, ''); const drop = () => { try { fs.unlinkSync(me); } catch {} }; process.on('exit', drop); for (const s of ['SIGINT', 'SIGTERM']) process.once(s, () => process.exit(1));
  for (let k = 0; ; k++) { const line = fs.readdirSync(q).filter((f) => { const pid = Number(f.split('-')[1]); try { process.kill(pid, 0); return true; } catch { try { fs.unlinkSync(path.join(q, f)); } catch {} return false; } }).sort(); if (line.indexOf(path.basename(me)) < slots) return drop; if (k === 0) console.log('Waiting for a turn…'); await sleep(700); } }

(async () => {
  os.setPriority(12); // everything started from here stays out of the way of a game being played
  const quick = opt('check') || opt('at'); fs.mkdirSync(OUT, { recursive: true });
  const { snaps, players, meta } = plays.run(slug), dir = path.join(ROOT, 'games', slug, 'lesson'), lesson = (await import(pathToFileURL(path.join(dir, 'lesson.js')).href + '?' + Date.now())).default;
  const film = { meta, players, snaps, css: fs.existsSync(path.join(dir, 'lesson.css')), ...await plan(lesson) }, words = film.beats.flatMap((b) => b.lines).map((l) => l.text).join(' ').split(' ').length;
  console.log(`${meta.title}: ${Math.floor(film.length / 60000)} min ${Math.round(film.length / 1000) % 60} s, ${film.beats.length} beats, ${words} words`);
  await turn(quick ? 'check' : 'full', quick ? 2 : 1);
  const srv = await serve(), base = `http://127.0.0.1:${srv.address().port}`, problems = new Map(), note = (m) => problems.set(m, (problems.get(m) || 0) + 1);
  const browsers = [], stop = async (code) => { for (const b of browsers) await b.close().catch(() => {}); srv.close(); process.exit(code); };
  const life = setTimeout(() => { console.error('STOPPED: this took too long.'); stop(1); }, quick ? 240000 : 1500000); life.unref();
  const set = async (chapter) => { const b = await launch(); browsers.push(b); const p = await b.newPage(); p.setDefaultTimeout(60000);
    p.on('pageerror', (e) => note('script error: ' + String(e.stack || e.message || e).slice(0, 500))); p.on('console', (m) => { if (m.type() === 'error' && !/favicon/.test(m.text())) note(m.text().slice(0, 500)); });
    await p.setViewport({ width: W, height: H, deviceScaleFactor: 1 }); await p.evaluateOnNewDocument(fs.readFileSync(path.join(__dirname, 'clock.js'), 'utf8'));
    await p.goto(base + '/tools/video/stage.html', { waitUntil: 'load' });
    await p.evaluate(async (f, len, n) => { window.__film = { ctx: new OfflineAudioContext(1, Math.ceil(len / 1000 * 24000) + 24000, 24000) }; for (let i = 0; i < 400 && !window.__setup; i++) await new Promise((ok) => window.__real.setTimeout(ok, 10)); await window.__setup(f, n); }, film, film.length, chapter);
    const cdp = await p.createCDPSession(); p.to = (t) => p.evaluate((x) => window.__to(x), t); p.shot = async (q = 93) => Buffer.from((await cdp.send('Page.captureScreenshot', { format: 'jpeg', quality: q, optimizeForSpeed: true })).data, 'base64'); return p; };
  // A chapter's own stretch of film: from the moment its title covers everything until the next title does
  const cover = (n) => (n === 0 ? 0 : n >= film.chapters.length ? film.length : film.chapters[n].start + (film.chapters[n].card ? 330 : 0)), pool = async (list, width, job) => { const q = [...list]; await Promise.all(Array.from({ length: width }, async () => { while (q.length) await job(q.shift()); })); };
  const report = () => { if (problems.size) console.log('PROBLEMS:\n' + [...problems].map(([m, c]) => ` - ${m}${c > 1 ? ` (x${c})` : ''}`).join('\n')); else console.log('No problems found.'); };
  try {
    if (quick) {
      const only = typeof opt('at') === 'string' ? opt('at').split(',').map(Number) : null, chosen = typeof opt('chapter') === 'string' ? opt('chapter').split(',').map((x) => Number(x) - 1) : null, cells = [];
      const list = (only ? only.map((t) => ({ t: t * 1000, name: `at-${t}.jpg` })) : film.beats.map((b) => ({ t: Math.max(b.start + 60, Math.min(b.end - 90, (b.lines.length ? b.lines.at(-1).end : b.end) - 60)), b })));
      const inside = (x, n) => x.b ? x.b.chapterNo === n : x.t >= cover(n) && x.t < cover(n + 1), todo = film.chapters.map((c, n) => n).filter((n) => (!chosen || chosen.includes(n)) && list.some((x) => inside(x, n)));
      await pool(todo.sort((a, b) => (cover(b + 1) - cover(b)) - (cover(a + 1) - cover(a))), 2, async (n) => { const p = await set(n), mine = list.filter((x) => inside(x, n)).sort((a, b) => a.t - b.t); let t = film.chapters[n].start;
        for (const x of mine) { while (t < x.t) { t = Math.min(x.t, t + 100); await p.to(t); } const jpg = await p.shot(88); if (only) { fs.writeFileSync(path.join(OUT, x.name), jpg); console.log(path.join(OUT, x.name)); } else cells.push({ ...x, jpg }); }
        if (!only) for (const end = cover(n + 1); t < end;) { t = Math.min(end, t + 100); await p.to(t); }
        await p.browser().close(); });
      if (!only) { cells.sort((a, b) => a.t - b.t);
        for (const f of fs.readdirSync(OUT)) if (/^sheet-/.test(f)) fs.unlinkSync(path.join(OUT, f));
        const b = await launch(); browsers.push(b); const q = await b.newPage(); await q.setViewport({ width: 1932, height: 700 });
        for (let k = 0; k * 9 < cells.length; k++) { await q.setContent(`<body style="margin:0;background:#222;color:#fff;font:600 17px sans-serif;display:grid;align-content:start;grid-template-columns:repeat(3,640px);gap:6px">${cells.slice(k * 9, k * 9 + 9).map((c) => `<div>${c.b.i + 1}. ${(c.b.start / 1000).toFixed(1)} s, chapter ${c.b.chapterNo + 1}, picture at ${(c.t / 1000).toFixed(1)}<br><img width=640 height=360 src="data:image/jpeg;base64,${c.jpg.toString('base64')}"></div>`).join('')}`); const f = path.join(OUT, `sheet-${k + 1}.jpg`); await q.screenshot({ path: f, type: 'jpeg', quality: 84, fullPage: true }); console.log(f); }
        console.log(film.beats.filter((b) => todo.includes(b.chapterNo)).map((b) => `${String(b.i + 1).padStart(3)} ${(b.start / 1000).toFixed(1).padStart(6)} s  ch ${b.chapterNo + 1}  ${b.by ? b.by + ': ' : ''}${b.lines.map((l) => l.text).join(' ') || '(silent)'}`).join('\n'));
      }
      report(); return stop(problems.size ? 1 : 0);
    }
    // The whole film: the chapters are made side by side and then joined
    const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'gn-film-')), total = Math.ceil(film.length / 1000 * FPS), t0 = Date.now(), N = film.chapters.length, files = [], rate = 24000, n = Math.ceil(film.length / 1000 * rate), fx = new Float32Array(n);
    const cut = (k) => (k >= N ? total : Math.ceil(cover(k) / 1000 * FPS)); let shotsTaken = 0;
    await pool(film.chapters.map((c, k) => k).sort((a, b) => (cut(b + 1) - cut(b)) - (cut(a + 1) - cut(a))), Number(opt('parts')) || 2, async (k) => {
      const p = await set(k), file = files[k] = path.join(tmp, `part${k}.mp4`), ff = spawn('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-c:v', 'mjpeg', '-framerate', String(FPS), '-i', '-', '-c:v', 'libx264', '-preset', 'medium', '-crf', '27', '-tune', 'animation', '-pix_fmt', 'yuv420p', '-vf', 'scale=in_range=full:out_range=tv,format=yuv420p', '-g', '60', '-threads', '2', file], { stdio: ['pipe', 'inherit', 'inherit'] }), done = new Promise((ok, no) => ff.on('exit', (c) => (c ? no(new Error('ffmpeg failed')) : ok())));
      let last = null;
      for (let i = Math.ceil(film.chapters[k].start / 1000 * FPS); i < cut(k + 1); i++) { const changed = await p.to(i * 1000 / FPS); if (i < cut(k)) continue; if (changed || !last) { last = await p.shot(); shotsTaken++; } if (!ff.stdin.write(last)) await new Promise((ok) => ff.stdin.once('drain', ok)); }
      ff.stdin.end(); await done;
      const from = Math.floor(film.chapters[k].start / 1000 * rate), upto = Math.min(n, Math.ceil(film.chapters[k + 1] ? film.chapters[k + 1].start / 1000 * rate + 2 * rate : n));
      const b64 = await p.evaluate(async (a, z) => { const b = await window.__film.ctx.startRendering(), d = b.getChannelData(0), o = new Int16Array(z - a); for (let i = a; i < z; i++) o[i - a] = Math.max(-1, Math.min(1, d[i] || 0)) * 32767; const u = new Uint8Array(o.buffer); let s = ''; for (let i = 0; i < u.length; i += 32768) s += String.fromCharCode(...u.subarray(i, i + 32768)); return btoa(s); }, from, upto);
      const raw = Buffer.from(b64, 'base64'); for (let i = 0; i * 2 + 1 < raw.length; i++) fx[from + i] += raw.readInt16LE(i * 2) / 32768;
      await p.browser().close(); });
    // Sound: effects from the pages, turned down while somebody speaks, and the voices
    const mix = new Float32Array(n), duck = new Float32Array(n).fill(1);
    for (const l of film.beats.flatMap((b) => b.lines)) for (let i = Math.floor((l.start - 120) / 1000 * rate); i < (l.end + 120) / 1000 * rate; i++) if (i >= 0 && i < n) duck[i] = 0.42;
    let g = 1; for (let i = 0; i < n; i++) { g += (duck[i] - g) * 0.0009; mix[i] = fx[i] * g; }
    for (const l of film.beats.flatMap((b) => b.lines)) { const b = fs.readFileSync(l.file), at = b.indexOf('data') + 8, from = Math.round(l.start / 1000 * rate); if (b.readUInt32LE(24) !== rate || b.readUInt16LE(34) !== 16) throw new Error('unexpected voice format'); for (let i = 0; at + i * 2 + 1 < b.length; i++) if (from + i < n) mix[from + i] += b.readInt16LE(at + i * 2) / 32768 * 1.25; }
    const wav = Buffer.alloc(44 + n * 2); wav.write('RIFF', 0); wav.writeUInt32LE(36 + n * 2, 4); wav.write('WAVEfmt ', 8); wav.writeUInt32LE(16, 16); wav.writeUInt16LE(1, 20); wav.writeUInt16LE(1, 22); wav.writeUInt32LE(rate, 24); wav.writeUInt32LE(rate * 2, 28); wav.writeUInt16LE(2, 32); wav.writeUInt16LE(16, 34); wav.write('data', 36); wav.writeUInt32LE(n * 2, 40);
    for (let i = 0; i < n; i++) { const x = mix[i]; wav.writeInt16LE(Math.round(Math.tanh(x) * 32000), 44 + i * 2); }
    fs.writeFileSync(path.join(tmp, 'sound.wav'), wav); fs.writeFileSync(path.join(tmp, 'list.txt'), files.map((f) => `file '${f}'`).join('\n'));
    const target = path.join(ROOT, 'games', slug, 'howto.mp4'), r = spawnSync('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'concat', '-safe', '0', '-i', path.join(tmp, 'list.txt'), '-i', path.join(tmp, 'sound.wav'), '-c:v', 'copy', '-af', 'loudnorm=I=-16:TP=-1.5:LRA=11,aresample=48000', '-c:a', 'aac', '-b:a', '128k', '-movflags', '+faststart', '-shortest', target + '.part.mp4'], { stdio: 'inherit' });
    if (r.status) throw new Error('ffmpeg could not join the film'); fs.renameSync(target + '.part.mp4', target); fs.rmSync(tmp, { recursive: true, force: true });
    console.log(`${target}: ${(fs.statSync(target).size / 1e6).toFixed(1)} MB, ${shotsTaken} of ${total} pictures were new, made in ${Math.round((Date.now() - t0) / 1000)} s`); report(); await stop(problems.size ? 1 : 0);
  } catch (e) { console.error('FAILED ' + (e.stack || e.message)); report(); await stop(1); }
})().catch((e) => { console.error('PROBLEM: ' + e.message); process.exit(1); });
