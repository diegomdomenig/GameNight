'use strict';
const fs = require('fs'), os = require('os'), path = require('path');
const puppeteer = require('puppeteer-core');
const LOCK = path.join(os.tmpdir(), 'gamenight-browser.lock');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const alive = (pid) => { try { process.kill(pid, 0); return true; } catch { return false; } };
// Only two browsers at once on this Mac. First come, first served, except that a quick picture may pass whole games that have waited less than 45 seconds.
const QUEUE = path.join(os.tmpdir(), 'gamenight-queue');
async function lock(quick = false) {
  fs.mkdirSync(QUEUE, { recursive: true });
  const mine = `${Date.now() + (quick ? 0 : 45000)}-${quick ? 'picture' : 'game'}-${process.pid}`, ticket = path.join(QUEUE, mine), drop = (f) => { try { fs.unlinkSync(f); } catch {} };
  fs.writeFileSync(ticket, ''); const leave = () => drop(ticket); process.on('exit', leave);
  for (const sig of ['SIGINT', 'SIGTERM']) process.once(sig, () => process.exit(1));
  for (;;) {
    const line = fs.readdirSync(QUEUE).filter((t) => alive(Number(t.split('-')[2])) || drop(path.join(QUEUE, t))).sort();
    if (line[0] === mine) for (const n of [1, 2]) { const f = LOCK + n;
      try { fs.writeFileSync(f, String(process.pid), { flag: 'wx' }); process.on('exit', () => drop(f)); leave(); return; }
      catch { let pid = 0; try { pid = Number(fs.readFileSync(f, 'utf8')); } catch {} if (pid && !alive(pid)) drop(f); } }
    await sleep(250);
  }
}
function chrome() {
  const base = path.join(os.homedir(), 'Library/Caches/ms-playwright');
  for (const d of fs.existsSync(base) ? fs.readdirSync(base).filter((x) => x.startsWith('chromium_headless_shell')) : []) for (const s of fs.readdirSync(path.join(base, d))) for (const n of ['chrome-headless-shell', 'headless_shell']) { const f = path.join(base, d, s, n); if (fs.existsSync(f)) return f; }
  return '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
}
const launch = () => puppeteer.launch({ executablePath: chrome(), headless: true, args: ['--no-first-run', '--mute-audio', '--disable-background-timer-throttling', '--disable-renderer-backgrounding'] });
module.exports = { lock, launch, sleep };
