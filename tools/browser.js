'use strict';
const fs = require('fs'), os = require('os'), path = require('path');
const puppeteer = require('puppeteer-core');
const LOCK = path.join(os.tmpdir(), 'gamenight-browser.lock');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const alive = (pid) => { try { process.kill(pid, 0); return true; } catch { return false; } };
// A frozen browser must not hold up everybody else: pictures get 90 seconds, whole games 4 minutes
const age = (f) => { try { return (Date.now() - fs.statSync(f).mtimeMs) / 1000; } catch { return 0; } };
const limit = (quick) => setTimeout(() => { console.error('STOPPED: this took too long, probably a frozen browser or a very busy Mac. Try once more.'); process.exit(1); }, quick ? 90000 : 240000).unref();
// Two lanes, first come, first served in each: at most two whole games and two quick pictures at once on this Mac.
async function lock(quick = false) {
  const queue = path.join(os.tmpdir(), quick ? 'gamenight-pictures' : 'gamenight-queue'), slots = quick ? [3, 4] : [1, 2];
  fs.mkdirSync(queue, { recursive: true });
  const mine = `${Date.now()}-${quick ? 'picture' : 'game'}-${process.pid}`, ticket = path.join(queue, mine), drop = (f) => { try { fs.unlinkSync(f); } catch {} };
  fs.writeFileSync(ticket, ''); const leave = () => drop(ticket); process.on('exit', leave);
  for (const sig of ['SIGINT', 'SIGTERM']) process.once(sig, () => process.exit(1));
  for (;;) {
    const line = fs.readdirSync(queue).filter((t) => alive(Number(t.split('-')[2])) || drop(path.join(queue, t))).sort();
    if (line[0] === mine) for (const n of slots) { const f = LOCK + n;
      try { fs.writeFileSync(f, String(process.pid), { flag: 'wx' }); process.on('exit', () => drop(f)); leave(); limit(quick); return; }
      catch { let pid = 0; try { pid = Number(fs.readFileSync(f, 'utf8')); } catch {} if (pid && !alive(pid)) drop(f); else if (pid && age(f) > 330) { try { process.kill(pid, 'SIGTERM'); } catch {} } } }
    await sleep(200);
  }
}
function chrome() {
  const base = path.join(os.homedir(), 'Library/Caches/ms-playwright');
  for (const d of fs.existsSync(base) ? fs.readdirSync(base).filter((x) => x.startsWith('chromium_headless_shell')) : []) for (const s of fs.readdirSync(path.join(base, d))) for (const n of ['chrome-headless-shell', 'headless_shell']) { const f = path.join(base, d, s, n); if (fs.existsSync(f)) return f; }
  return '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
}
const launch = () => puppeteer.launch({ executablePath: chrome(), headless: true, args: ['--no-first-run', '--mute-audio', '--disable-background-timer-throttling', '--disable-renderer-backgrounding'] });
module.exports = { lock, launch, sleep };
