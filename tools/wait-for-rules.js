'use strict';
// node tools/wait-for-rules.js <slug>  Waits up to 55 s until a game's rules are written and pass a quick simulation.
const fs = require('fs'), path = require('path'), { spawnSync } = require('child_process');
const slug = process.argv[2], dir = path.join(__dirname, '..', 'games', slug), t0 = Date.now();
const ready = () => ['game.js', 'meta.json', 'VIEWS.md', 'test.js'].every((f) => fs.existsSync(path.join(dir, f)));
(function look() {
  if (ready()) { const r = spawnSync(process.execPath, [path.join(__dirname, 'simulate.js'), slug, '5'], { encoding: 'utf8', timeout: 25000 }); if (r.status === 0) { console.log('READY'); process.exit(0); } }
  if (Date.now() - t0 > 45000) { console.log('NOT READY YET, run this again'); process.exit(0); }
  setTimeout(look, 5000);
})();
