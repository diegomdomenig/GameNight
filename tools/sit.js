'use strict';
// Sit down at a game and play it by hand, one move at a time. The game is kept in a file between commands.
//   node tools/sit.js <file> new <slug> [seed]     start a game
//   node tools/sit.js <file> table                 what everybody sees
//   node tools/sit.js <file> phone <seat>          what one player sees
//   node tools/sit.js <file> act <seat> '<json>'   make a move; prints the refusal, or what changed for everybody
//   node tools/sit.js <file> bot <seat>            what the robot would do here (does not do it)
//   node tools/sit.js <file> wait                  let the running timer run out
//   node tools/sit.js <file> undo                  take back the last act or wait
//   node tools/sit.js <file> log                   every move so far
const fs = require('fs'), { Session, makeRng } = require('../lib/session'), games = require('../lib/games');
const [file, cmd, a, b] = process.argv.slice(2), show = (x) => console.log(typeof x === 'string' ? x : JSON.stringify(x, null, 1));
if (!file || !cmd) { console.log(fs.readFileSync(__filename, 'utf8').split('\n').slice(1, 11).join('\n').replace(/^\/\/ ?/gm, '')); process.exit(1); }
try { const n = file + '.note'; if (cmd !== 'new' && fs.existsSync(n)) { show('*** NOTE FROM THE TEAM LEAD ***\n' + fs.readFileSync(n, 'utf8') + '*** END OF NOTE ***'); fs.renameSync(n, n + '.read'); } } catch {}
const names = ['Ana', 'Ben', 'Cleo', 'Dov'], colors = ['#ff5a4f', '#3fa9ff', '#ffc928', '#46c96b'], shapes = ['circle', 'square', 'triangle', 'diamond'];
const players = names.map((name, seat) => ({ seat, name, color: colors[seat], shape: shapes[seat] }));
let d = cmd === 'new' ? { slug: a, seed: Number(b) || 1, now: 1e6, log: [], past: [] } : JSON.parse(fs.readFileSync(file, 'utf8'));
const { game, problems } = games.check(d.slug); if (!game) { show(problems.join('\n')); process.exit(1); }
let due = null; const clock = { now: () => d.now, set: (fn, ms) => (due = { fn, at: d.now + ms }), clear: (x) => { if (due === x) due = null; } };
const s = cmd === 'new' ? new Session({ game, slug: d.slug, players, seed: d.seed, clock }) : new Session({ game, slug: d.slug, players, clock, saved: d.saved });
if (cmd !== 'new') s.resume();
const table = () => s.tableView(), phone = (i) => s.phoneView(i), t = () => (s.timerView() ? `Timer "${s.timerView().name}": ${Math.round(s.timerView().left / 1000)} s left.` : 'No timer running.');
const status = () => { const v = table(); show(s.result ? 'GAME OVER ' + JSON.stringify(s.result) : `Phase ${v.phase}. Must act: ${v.waiting.map((i) => `${i} ${names[i]}`).join(', ') || 'nobody'}. ${t()}`); };
function diff(x, y, at = '', out = []) { if (JSON.stringify(x) === JSON.stringify(y)) return out; if (x && y && typeof x === 'object' && typeof y === 'object' && Array.isArray(x) === Array.isArray(y)) { for (const k of new Set([...Object.keys(x), ...Object.keys(y)])) diff(x[k], y[k], at + '/' + k, out); } else out.push(`${at}: ${JSON.stringify(x)} -> ${JSON.stringify(y)}`.slice(0, 500)); return out; }
const save = () => { d.saved = s.save(); fs.writeFileSync(file, JSON.stringify(d)); };
function step(label, fn) {
  const before = [table(), 0, 1, 2, 3].map((x, i) => (i ? phone(x) : x)); d.past.push(JSON.stringify({ saved: d.saved, now: d.now })); if (d.past.length > 40) d.past.shift();
  const refused = fn(); if (refused) { d.past.pop(); show('REFUSED: ' + refused); return; }
  d.log.push(label); const ev = s.takeEvents(); if (ev.length) show('Events on the table: ' + JSON.stringify(ev.map((e) => [e.name, e.data])));
  ['table', ...names].forEach((n, i) => { const c = diff(before[i], i ? phone(i - 1) : table()); if (c.length) show(`${n} now sees:\n  ` + c.slice(0, 60).join('\n  ')); }); status(); save();
}
if (cmd === 'new') { s.takeEvents(); save(); status(); }
else if (cmd === 'table') { show(table()); status(); }
else if (cmd === 'phone') { show(phone(Number(a))); }
else if (cmd === 'bot') { show(game.bot(phone(Number(a)), Number(a), makeRng({ s: d.log.length * 31 + Number(a) })) || 'nothing'); }
else if (cmd === 'act') { d.now += 5000; if (due && d.now >= due.at) d.now = due.at - 1; step(`${names[a]} ${b}`, () => s.act(Number(a), JSON.parse(b))); }
else if (cmd === 'wait') { if (!due) show('No timer is running.'); else { const p = due; due = null; d.now = p.at; step('time ran out', () => { p.fn(); }); } }
else if (cmd === 'undo') { const p = d.past.pop(); if (!p) show('Nothing to take back.'); else { const o = JSON.parse(p); d.saved = o.saved; d.now = o.now; d.log.pop(); fs.writeFileSync(file, JSON.stringify(d)); show('Taken back.'); } }
else if (cmd === 'log') show(d.log.join('\n') || 'No moves yet.');
else show('Unknown command.');
process.exit(0);
