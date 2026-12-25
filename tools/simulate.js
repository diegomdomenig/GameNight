'use strict';
// node tools/simulate.js <slug> [games=150] [--from=1]  Plays whole games with robots on a fake clock and checks the contract.
try { require('os').setPriority(15); } catch {} // give way to browsers and people
const { Session, makeRng, clone } = require('../lib/session');
const games = require('../lib/games');
const [slug, countArg] = process.argv.slice(2).filter((a) => !a.startsWith("--")), COUNT = Number(countArg) || 150, FROM = Number((process.argv.find((a) => a.startsWith('--from=')) || '').slice(7)) || 1, MAX = 4000, BUDGET = 50000;
const g = games.check(slug);
if (g.problems.length) { const only = g.problems.filter((p) => !/^missing (table|phone|cover)/.test(p)); if (only.length || !g.game) { if (!g.game && !only.length) { g.game = require(require('path').join(games.ROOT, slug, 'game.js')); console.log('Note: ' + g.problems.join(', ')); } else { console.error(g.problems.join('\n')); process.exit(1); } } }
const names = ['Ana', 'Ben', 'Cleo', 'Dov'], cols = ['#ff5a4f', '#3fa9ff', '#ffc928', '#46c96b'], shapes = ['circle', 'square', 'triangle', 'diamond'];
const players = names.map((name, seat) => ({ seat, name, color: cols[seat], shape: shapes[seat], bot: true }));

function play(seed) {
  let now = 1e6, pending = null, steps = 0, timed = 0;
  const clock = { now: () => now, set: (fn, ms) => (pending = { fn, at: now + ms }), clear: (x) => { if (pending === x) pending = null; } };
  const rng = makeRng({ s: seed * 7919 + 13 }), phases = {}, seen = [], refusals = {};
  let s = new Session({ game: g.game, slug, players, seed, clock });
  const fail = (m) => { const e = new Error(`seed ${seed}, step ${steps}: ${m}`); e.state = s.state; throw e; };
  while (!s.result) {
    if (++steps > MAX) fail(`game did not end in ${MAX} steps`);
    const t = s.tableView();
    if (typeof t.phase !== 'string') fail('table view needs a phase string');
    if (!Array.isArray(t.waiting)) fail('table view needs a waiting array');
    phases[t.phase] = (phases[t.phase] || 0) + 1;
    const views = players.map((p) => s.phoneView(p.seat));
    views.forEach((v, i) => { if (!!v.yourMove !== t.waiting.includes(i)) fail(`phase ${t.phase}: seat ${i} yourMove is ${v.yourMove} but waiting is [${t.waiting}]`); });
    if (!t.waiting.length && !pending) fail(`phase ${t.phase} is stuck: nobody can move and no timer is running`);
    if (JSON.stringify(clone(s.state)) !== JSON.stringify(s.state)) fail('state is not plain JSON');
    if (rng.chance(0.02)) { const saved = clone(s.save()); s.dispose(); pending = null; s = new Session({ game: g.game, slug, clock, players: saved.players, saved }); s.resume(); }
    if (rng.chance(0.15)) { // nonsense and out-of-turn moves must be refused politely, never crash
      const base = seen.length && rng.chance(0.8) ? clone(rng.pick(seen)) : { type: 'nonsense' };
      const keys = Object.keys(base).filter((k) => k !== 'type');
      if (keys.length && rng.chance(0.6)) base[rng.pick(keys)] = rng.pick([null, -1, 99, 'x', [], {}, 1.5, '__proto__', [0, 0, 0, 0, 0, 0, 0]]);
      const seat = rng.int(4), before = JSON.stringify(s.state);
      try { const r = s.act(seat, base); if (base.type === 'nonsense' && r == null) fail('accepted an unknown action type'); if (r != null && before !== JSON.stringify(s.state)) fail('refused a move but changed the state'); }
      catch (e) { if (e.state) throw e; fail(`crashed on ${JSON.stringify(base)} from seat ${seat}: ${e.stack}`); }
      if (s.result) break; continue;
    }
    let moved = false;
    if (!(pending && rng.chance(0.06))) for (const i of rng.shuffle(t.waiting)) {
      const move = g.game.bot(views[i], i, rng);
      if (!move) fail(`phase ${t.phase}: robot ${i} had to move but returned nothing`);
      let r; try { r = s.act(i, move); } catch (e) { fail(`crashed on robot move ${JSON.stringify(move)}: ${e.stack}`); }
      if (r) { refusals[r] = (refusals[r] || 0) + 1; if (refusals[r] > 60) fail(`robot moves keep being refused: "${r}" for ${JSON.stringify(move)}`); continue; }
      seen.push(move); moved = true; break;
    }
    if (!moved && pending) { const p = pending; pending = null; now = p.at; timed++; try { p.fn(); } catch (e) { fail(`crashed on timeout: ${e.stack}`); } }
    now += 700;
  }
  const r = s.result;
  if (typeof r.headline !== 'string' || !Array.isArray(r.winners)) fail('over() must return {headline, detail, winners:[seats]}');
  s.tableView(); players.forEach((p) => s.phoneView(p.seat));
  return { steps, timed, phases, r, minutes: (now - 1e6) / 60000 };
}
const t0 = Date.now(), wins = [0, 0, 0, 0], all = {}; let steps = 0, done = 0, none = 0, heads = {};
try {
  for (let i = 1; i <= COUNT && Date.now() - t0 < BUDGET; i++) { const o = play(FROM + i - 1); done++; steps += o.steps; o.r.winners.forEach((w) => wins[w]++); if (!o.r.winners.length) none++; for (const k in o.phases) all[k] = (all[k] || 0) + o.phases[k]; heads[o.r.headline] = (heads[o.r.headline] || 0) + 1; }
} catch (e) { console.error('FAILED ' + e.message); if (process.argv.includes('--state')) console.error(JSON.stringify(e.state, null, 1).slice(0, 6000)); process.exit(1); }
if (done < COUNT) console.log(`TIME RAN OUT after ${done} of ${COUNT} games. Go on with --from=${FROM + done}`);
console.log(`OK ${slug}: ${done} games, about ${Math.round(steps / done)} steps each. Wins by seat ${wins.join('/')}, nobody won ${none}.\nPhases seen: ${Object.entries(all).map(([k, v]) => k + ' ' + v).join(', ')}\nEndings: ${Object.entries(heads).sort((a, b) => b[1] - a[1]).slice(0, 6).map(([k, v]) => `${k} (${v})`).join('; ')}`);
process.exit(0);
