'use strict';
// Somebody's Heavy: all rules. See VIEWS.md for the exact views, actions and events.
const SEATS = [0, 1, 2, 3];
const C = {
  EXPEDITIONS: 3, FLOORS: 4, STRAND_MIN: 2, STRAND_MAX: 8, ROPE_MIN: 12, ROPE_MAX: 28, CLAIM_MAX: 8,
  BASE_VALUES: [1, 3, 5, 8, 11], FLOOR_BONUS: 3, FRAY_LOSS: 4, CALM_MIN: 6, CREAK_MIN: 2,
  THANKS: 1, SPOILS: 1, LAST: 2, // coins in daylight for each weight thrown, and for each coin of the relic that a right Search brings down; how often the last expedition counts
};
const MS = {
  claims: 5000, descend: 3000, haggle: 15000, grabDark: 1500, grabTaken: 2400, grabCrumble: 2800, grabLoad: 3600,
  talk: 30000, voteDark: 1200, voteCount: 3600, argue: 40000, argueCertain: 15000, throwDark: 1200, throwFall: 5000,
  searchName: 1900, searchOpen: 2800, searchVerdict: 4600, strain: 1250, silence: 2000, holdClue: 4800, holdFray: 4500,
  snapCrack: 2400, snapStrand: 1700, snapSum: 2600, snapBags: 4500, snapLosses: 6000, surfaceLight: 2200, surfaceBags: 5000,
  confession: 25000, scores: 20000,
};
const SHAPES = ['Cup', 'Mask', 'Drum', 'Urn', 'Idol'], MATERIALS = ['Clay', 'Bronze', 'Silver', 'Gold'], LANTERNS = ['sun', 'moon', 'fish', 'key'];
const CLUES = {
  calm: { key: 'calm', word: 'Calm', range: '6 or more to spare', line: 'Barely noticed you.' },
  creaking: { key: 'creaking', word: 'Creaking', range: '2 to 5 to spare', line: 'It is thinking about it.' },
  screaming: { key: 'screaming', word: 'Screaming', range: '0 or 1 to spare', line: 'That was far too close.' },
};
const FELL = ['Nothing fell.', 'One thing fell.', 'Two things fell.', 'Three things fell.', 'Four things fell. Who are you people?'];
const KEPT = ['', 'One of you threw nothing.', 'Two of you threw nothing.', 'Three of you threw nothing.', 'Four of you threw nothing. Charming.'];
const SNAP_LINES = ['The rope has resigned.', 'Somebody was heavy.', 'Gravity sends its regards.'];
const SURFACE_LINES = ['Daylight. Act innocent.', 'Everyone made it. Count your spoons.', 'The rope would like a word.'];
const TALK = ['haggle', 'talk', 'argue'], READY = ['haggle', 'talk', 'argue', 'confession', 'scores'], LOCK = ['deal', 'reach', 'vote', 'throw'];

// ---------- relics: an id is "floor-weight", e.g. "2-5" is the Bronze Idol ----------
function relic(id) {
  const floor = +id[0], weight = +id[2], material = MATERIALS[floor - 1], shape = SHAPES[weight - 1];
  return { id, name: material + ' ' + shape, floor, material: material.toLowerCase(), shape: shape.toLowerCase(), weight, value: C.BASE_VALUES[weight - 1] + C.FLOOR_BONUS * (floor - 1) };
}
const floorIds = (f) => [1, 2, 3, 4, 5].map((w) => f + '-' + w);
const R = (ids) => ids.map(relic);
const weigh = (ids) => ids.reduce((n, id) => n + relic(id).weight, 0);
const worth = (ids) => ids.reduce((n, id) => n + relic(id).value, 0);
const sum = (a) => a.reduce((x, y) => x + y, 0);
const byWeight = (ids) => ids.slice().sort((a, b) => a[2] - b[2] || a[0] - b[0]); // public order: never hints at owners
const byValue = (ids) => ids.slice().sort((a, b) => relic(b).value - relic(a).value || b[2] - a[2]);
const heaviest = (ids) => ids.slice().sort((a, b) => b[2] - a[2] || relic(b).value - relic(a).value)[0] || null;
const minus = (ids, id) => ids.filter((x) => x !== id);
// What a seat has thrown by choice in this expedition: it pays C.THANKS coins a weight, but only in daylight
const thanksOf = (s, i) => C.THANKS * sum(s.hauls.filter((h) => h.shown && h.choices[i].kind === 'throw').map((h) => relic(h.choices[i].relic).weight));
// The relic that each right Search brought down pays its searcher, also only in daylight. Two who caught the same bag are both paid.
const spoilOf = (h, x) => { const y = x.correct && h.searches.find((z) => z.correct && z.target === x.target && z.lost); return y ? C.SPOILS * relic(y.lost).value : 0; };
const shownSearches = (s, h) => h.searches.filter((x, k) => h.n < s.hauls.length || (s.phase !== 'throwReveal' && (s.phase !== 'search' || k < s.show.k || (k === s.show.k && s.step === 'verdict'))));
const spoilsOf = (s, i) => sum(s.hauls.filter((h) => h.shown).flatMap((h) => shownSearches(s, h).filter((x) => x.searcher === i).map((x) => spoilOf(h, x))));
const timesOf = (s) => (s.expedition === C.EXPEDITIONS ? C.LAST : 1);
const loadOf = (s) => sum(s.bags.map(weigh));
const none = () => [null, null, null, null];

// ---------- pure rules, also used by test.js ----------
function rollStrands(rng) { for (;;) { const a = SEATS.map(() => rng.range(C.STRAND_MIN, C.STRAND_MAX)), t = sum(a); if (t >= C.ROPE_MIN && t <= C.ROPE_MAX) return a; } }
function resolveReach(reach, ids) {
  const hands = (id) => reach.filter((r) => r === id).length;
  return { taken: ids.filter((id) => hands(id) === 1), crumbled: ids.filter((id) => hands(id) > 1), left: ids.filter((id) => !hands(id)) };
}
const goesDeeper = (votes) => votes.filter(Boolean).length >= 2;
const clueFor = (spare) => (spare >= C.CALM_MIN ? 'calm' : spare >= C.CREAK_MIN ? 'creaking' : 'screaming');
const nextSafe = (safe, load, clue) => Math.max(0, Math.max(safe, load + (clue === 'calm' ? C.CALM_MIN : clue === 'creaking' ? C.CREAK_MIN : 0)) - C.FRAY_LOSS);
function snapLosses(bags) {
  const w = bags.map(weigh), top = Math.max(...w);
  return bags.map((b, i) => (w[i] === top ? b.slice() : byValue(b).slice(0, Math.ceil(b.length / 2))));
}
// Every search is judged on the same bags. Penalties are dealt out in the order they are shown.
function judge(bags, choices) {
  const w = bags.map(weigh), top = Math.max(...w), now = bags.map((b) => b.slice()), caught = [];
  return SEATS.filter((i) => choices[i].kind === 'search').map((searcher) => {
    const target = choices[searcher].target, correct = w[target] === top, payer = correct ? target : searcher, gone = bags[target].filter((id) => !now[target].includes(id));
    const already = correct && caught.includes(target), lost = already ? null : heaviest(now[payer]);
    if (correct) caught.push(target);
    if (lost) now[payer] = minus(now[payer], lost);
    return { searcher, target, correct, payer, already, lost, bag: byWeight(bags[target]), weight: w[target], gone };
  });
}
function standings(s) {
  const best = SEATS.map((i) => Math.max(0, ...s.banks.map((b) => b[i])));
  const cmp = (a, b) => s.total[b] - s.total[a] || s.lies[a] - s.lies[b] || best[b] - best[a];
  const order = SEATS.slice().sort((a, b) => cmp(a, b) || a - b), place = {};
  order.forEach((x, k) => { place[x] = k && !cmp(order[k - 1], x) ? place[order[k - 1]] : k + 1; });
  const winners = order.filter((x) => place[x] === 1).sort(), tied = order.filter((x) => s.total[x] === s.total[order[0]]);
  const decidedBy = winners.length > 1 ? 'shared' : tied.length === 1 ? 'treasure' : tied.filter((x) => s.lies[x] === s.lies[order[0]]).length === 1 ? 'lies' : 'best';
  const award = (key, name, list, note) => { const v = Math.max(...list); return v > 0 ? [{ key, name, note, value: v, seats: SEATS.filter((i) => list[i] === v) }] : []; };
  return {
    winners, decidedBy, order: order.map((seat) => ({ seat, place: place[seat], score: s.total[seat], lies: s.lies[seat], best: best[seat], banks: s.banks.map((b) => b[seat]) })),
    awards: [...award('liar', 'Biggest Liar', s.gap, 'points, by the size of the lies'), ...award('pockets', 'Heaviest Pockets', s.pockets, 'weight in one bag'),
      ...award('generous', 'Most Generous', s.given, 'weight thrown by choice'), ...award('butterfingers', 'Butterfingers', s.fumbles, 'relics crumbled in these hands')],
  };
}

// ---------- flow ----------
function go(s, ctx, phase, step, ms) {
  if (phase !== s.phase || phase === 'confession' || (phase === 'search' && step === 'name')) s.turn++;
  s.phase = phase; s.step = step || null; s.ready = [false, false, false, false];
  if (LOCK.includes(phase)) s.locked = none();
  if (ms) ctx.timer(ms, phase); else ctx.clearTimer();
}
function deal(s, ctx) {
  s.expedition++; s.strands = rollStrands(ctx.rng); s.claims = none(); s.posts = none(); s.bags = [[], [], [], []];
  s.floor = 0; s.depth = 0; s.up = false; s.safe = C.ROPE_MIN; s.last = null; s.news = none(); s.status = {}; s.floors = []; s.hauls = []; s.show = {}; s.result = null;
  go(s, ctx, 'deal'); ctx.emit('deal', { expedition: s.expedition });
}
function descend(s, ctx) { s.floor++; s.depth = s.floor; s.show = {}; go(s, ctx, 'descend', null, MS.descend); ctx.emit('descend', { floor: s.floor }); }
function argue(s, ctx) {
  s.up = true; s.show = {};
  if (loadOf(s) === 0) return surface(s, ctx, true);
  s.certain = loadOf(s) <= s.safe;
  go(s, ctx, 'argue', null, s.certain ? MS.argueCertain : MS.argue);
  ctx.emit('argue', { certain: s.certain, haulsLeft: s.floor });
}
function endArgue(s, ctx) {
  const w = s.bags.map(weigh), gap = SEATS.map((i) => Math.abs(s.claims[i] - s.strands[i]));
  gap.forEach((g, i) => { if (g) s.lies[i]++; s.gap[i] += g; s.pockets[i] = Math.max(s.pockets[i], w[i]); });
  s.hauls.push({ n: s.hauls.length + 1, from: s.floor, claims: s.claims.slice(), strands: s.strands.slice(), weights: w, loadFrom: sum(w), choices: null, thrown: [], searches: [], loadTo: null, clue: null, held: null, frayed: null });
  go(s, ctx, 'throw');
}
function grab(s, ctx) {
  const reach = s.locked.slice(), r = resolveReach(reach, floorIds(s.floor));
  s.floors.push({ floor: s.floor, reach, ...r, votes: null });
  s.show = { loadFrom: loadOf(s) };
  go(s, ctx, 'grab', 'dark', MS.grabDark); ctx.emit('hush');
}
function throwReveal(s, ctx) {
  const h = s.hauls[s.hauls.length - 1];
  h.choices = s.locked.map((c, i) => (c.kind === 'nothing' && !s.bags[i].length ? { kind: 'empty' } : c));
  s.show = {}; go(s, ctx, 'throwReveal', 'dark', MS.throwDark); ctx.emit('hush');
}
function afterThrows(s, ctx) {
  const h = s.hauls[s.hauls.length - 1];
  h.loadTo = loadOf(s); s.show = {};
  if (h.loadTo === 0) return surface(s, ctx, true);
  go(s, ctx, 'haul', 'strain0', MS.strain); ctx.emit('strain', { seat: 0 });
}
function openSearch(s, ctx, k) { s.show = { k }; const x = s.hauls[s.hauls.length - 1].searches[k]; go(s, ctx, 'search', 'name', MS.searchName); ctx.emit('searchName', { searcher: x.searcher, target: x.target }); }
function haulResult(s, ctx) {
  const h = s.hauls[s.hauls.length - 1], spare = sum(s.strands) - h.loadTo;
  h.held = spare >= 0;
  if (!h.held) { s.show = { line: ctx.rng.pick(SNAP_LINES), lost: snapLosses(s.bags) }; go(s, ctx, 'snap', 'crack', MS.snapCrack); return ctx.emit('snap', { line: s.show.line }); }
  h.clue = clueFor(spare); s.last = { load: h.loadTo, clue: h.clue }; s.safe = nextSafe(s.safe, h.loadTo, h.clue); s.news = none();
  s.floor--; s.show = {}; go(s, ctx, 'hold', 'clue', MS.holdClue); ctx.emit('hold', { clue: h.clue, floor: s.floor });
}
function fray(s, ctx) {
  const alive = SEATS.filter((i) => s.strands[i] > 0), seat = alive.length ? ctx.rng.pick(alive) : -1;
  s.news = SEATS.map((i) => { const from = s.strands[i], to = i === seat ? Math.max(0, from - C.FRAY_LOSS) : from; return { frayed: i === seat, from, to }; });
  s.strands = s.news.map((n) => n.to); s.hauls[s.hauls.length - 1].frayed = seat;
  go(s, ctx, 'hold', 'fray', MS.holdFray); ctx.emit('fray');
}
function surface(s, ctx, empty) {
  s.floor = 0; s.up = true; s.show = { empty: !!empty, line: ctx.rng.pick(SURFACE_LINES), lost: [[], [], [], []] };
  go(s, ctx, 'surface', 'light', MS.surfaceLight); ctx.emit('surface', { empty: !!empty, line: s.show.line });
}
function bank(s, outcome) {
  const kept = s.bags.map((b, i) => b.filter((id) => !s.show.lost[i].includes(id))), times = timesOf(s), paid = (f) => SEATS.map((i) => (outcome === 'surface' ? f(s, i) : 0)), thanks = paid(thanksOf), spoils = paid(spoilsOf), gained = kept.map((k, i) => (worth(k) + thanks[i] + spoils[i]) * times);
  s.banks.push(gained); gained.forEach((g, i) => { s.total[i] += g; });
  const w = s.bags.map(weigh), top = Math.max(...w);
  s.result = { outcome, lost: s.show.lost.map(byWeight), kept: kept.map(byWeight), gained, thanks, spoils, times, heaviest: w.map((x) => top > 0 && x === top) };
}
function confess(s, ctx, page) { s.bags = [[], [], [], []]; s.show = { page }; go(s, ctx, 'confession', ['strands', 'hands', 'throws'][page - 1], MS.confession); ctx.emit('confession', { page }); }

// Moves on from the current phase and step, whether a timer ran out or everybody is done.
function advance(s, ctx) {
  const h = s.hauls[s.hauls.length - 1], f = s.floors[s.floors.length - 1], at = s.phase + (s.step ? ':' + s.step : '');
  switch (at) {
    case 'deal': s.claims = s.posts.slice(); go(s, ctx, 'claims', null, MS.claims); return ctx.emit('claims', { claims: s.claims, sum: sum(s.claims) });
    case 'claims': return descend(s, ctx);
    case 'descend': go(s, ctx, 'haggle', null, MS.haggle); return ctx.emit('talk', { phase: 'haggle' });
    case 'haggle': return go(s, ctx, 'reach');
    case 'reach': return grab(s, ctx);
    case 'grab:dark':
      go(s, ctx, 'grab', 'taken', MS.grabTaken); f.taken.forEach((id) => { s.status[id] = 'taken'; });
      return ctx.emit('grab', { taken: s.dark ? null : R(f.taken) });
    case 'grab:taken':
      if (f.crumbled.length) { f.crumbled.forEach((id) => { s.status[id] = 'crumbled'; }); go(s, ctx, 'grab', 'crumble', MS.grabCrumble); return ctx.emit('crumble', { relics: R(f.crumbled) }); }
      // falls through
    case 'grab:crumble':
      f.left.forEach((id) => { s.status[id] = 'left'; });
      f.reach.forEach((id, i) => { if (f.taken.includes(id)) s.bags[i].push(id); else if (f.crumbled.includes(id)) s.fumbles[i]++; });
      go(s, ctx, 'grab', 'load', MS.grabLoad); return ctx.emit('load', { from: s.show.loadFrom, to: loadOf(s) });
    case 'grab:load': if (s.floor === C.FLOORS) return argue(s, ctx); s.show = {}; go(s, ctx, 'talk', null, MS.talk); return ctx.emit('talk', { phase: 'talk' });
    case 'talk': return go(s, ctx, 'vote');
    case 'vote': f.votes = s.locked.slice(); go(s, ctx, 'voteReveal', 'dark', MS.voteDark); return ctx.emit('hush');
    case 'voteReveal:dark': { go(s, ctx, 'voteReveal', 'count', MS.voteCount); const v = voteShow(f); return ctx.emit('vote', { deeper: v.deeper, up: v.up, goes: v.goes }); }
    case 'voteReveal:count': return goesDeeper(f.votes) ? descend(s, ctx) : argue(s, ctx);
    case 'argue': return endArgue(s, ctx);
    case 'throw': return throwReveal(s, ctx);
    case 'throwReveal:dark': {
      h.choices.forEach((c, i) => { if (c.kind === 'throw') { s.bags[i] = minus(s.bags[i], c.relic); s.given[i] += relic(c.relic).weight; h.thrown.push(c.relic); } });
      h.thrown = byWeight(h.thrown); h.afterThrows = loadOf(s); h.searches = judge(s.bags, h.choices); h.shown = true;
      go(s, ctx, 'throwReveal', 'fall', MS.throwFall);
      return ctx.emit('throw', { fell: h.thrown.length, relics: s.dark ? null : R(h.thrown), from: h.loadFrom, to: h.afterThrows });
    }
    case 'throwReveal:fall': return h.searches.length ? openSearch(s, ctx, 0) : afterThrows(s, ctx);
    case 'search:name': { const x = h.searches[s.show.k]; go(s, ctx, 'search', 'open', MS.searchOpen); return ctx.emit('searchOpen', { target: x.target, bag: R(x.bag), weight: x.weight }); }
    case 'search:open': {
      const x = h.searches[s.show.k]; s.searchUsed[x.searcher] = true; if (x.lost) s.bags[x.payer] = minus(s.bags[x.payer], x.lost);
      go(s, ctx, 'search', 'verdict', MS.searchVerdict); return ctx.emit('searchVerdict', { correct: x.correct, payer: x.payer, relic: x.lost && relic(x.lost) });
    }
    case 'search:verdict': return s.show.k + 1 < h.searches.length ? openSearch(s, ctx, s.show.k + 1) : afterThrows(s, ctx);
    case 'haul:strain0': case 'haul:strain1': case 'haul:strain2': { const k = +s.step[6] + 1; go(s, ctx, 'haul', 'strain' + k, MS.strain); return ctx.emit('strain', { seat: k }); }
    case 'haul:strain3': go(s, ctx, 'haul', 'silence', MS.silence); return ctx.emit('silence');
    case 'haul:silence': return haulResult(s, ctx);
    case 'hold:clue': return s.floor === 0 ? surface(s, ctx, false) : fray(s, ctx);
    case 'hold:fray': return argue(s, ctx);
    case 'snap:crack': case 'snap:strand0': case 'snap:strand1': case 'snap:strand2': {
      const k = s.step === 'crack' ? 0 : +s.step[6] + 1; go(s, ctx, 'snap', 'strand' + k, MS.snapStrand);
      return ctx.emit('snapStrand', { seat: k, claim: s.claims[k], truth: s.strands[k], running: sum(s.strands.slice(0, k + 1)) });
    }
    case 'snap:strand3': go(s, ctx, 'snap', 'sum', MS.snapSum); return ctx.emit('snapSum', { rope: sum(s.strands), load: h.loadTo });
    case 'snap:sum': go(s, ctx, 'snap', 'bags', MS.snapBags); return ctx.emit('bags', { outcome: 'snap' });
    case 'snap:bags': bank(s, 'snap'); go(s, ctx, 'snap', 'losses', MS.snapLosses); return ctx.emit('losses', { gained: s.result.gained });
    case 'surface:light': bank(s, 'surface'); go(s, ctx, 'surface', 'bags', MS.surfaceBags); return ctx.emit('bags', { outcome: 'surface' });
    case 'snap:losses': case 'surface:bags': return confess(s, ctx, 1);
    case 'confession:strands': return confess(s, ctx, 2);
    case 'confession:hands': return confess(s, ctx, 3);
    case 'confession:throws': s.show = {}; s.past = SEATS.map((i) => ({ threw: s.given[i], lies: s.lies[i] })); go(s, ctx, 'scores', null, MS.scores); return ctx.emit('scores', { gained: s.result.gained });
    case 'scores': if (s.expedition < C.EXPEDITIONS) return deal(s, ctx); go(s, ctx, 'final'); return ctx.emit('final', { winners: standings(s).winners });
  }
}

const waiting = (s) => (LOCK.includes(s.phase) ? SEATS.filter((i) => s.locked[i] == null) : READY.includes(s.phase) ? SEATS.filter((i) => !s.ready[i]) : []);

function act(s, seat, a, ctx) {
  if (seat === -1) {
    if (a.type !== 'darkShaft' || typeof a.on !== 'boolean') return 'The table cannot do that.';
    if (s.phase !== 'deal' || s.expedition !== 1) return 'Dark Shaft can only be switched before the first claims are in.';
    s.dark = a.on; return;
  }
  if (!SEATS.includes(seat)) return 'You have no lantern in this cage.';
  if (a.turn !== undefined && a.turn !== s.turn) return 'Too late, the cage has moved on.';
  const lock = (v) => { s.locked[seat] = v; ctx.emit('lock'); if (!waiting(s).length) advance(s, ctx); };
  const open = (phase) => (s.phase !== phase ? 'Not now. Look at the table.' : s.locked[seat] != null ? 'You have already locked in.' : null);
  switch (a.type) {
    case 'post': { const no = open('deal'); if (no) return no; if (!goodClaim(a.claim)) return 'Claim a number from 0 to 8.'; s.posts[seat] = a.claim; return lock(true); }
    case 'claim': {
      if (!TALK.includes(s.phase)) return 'Claims are frozen right now.';
      if (!goodClaim(a.claim)) return 'Claim a number from 0 to 8.';
      const from = s.claims[seat]; if (from === a.claim) return;
      s.claims[seat] = a.claim; ctx.emit('claim', { seat, from, to: a.claim, sum: sum(s.claims) }); return;
    }
    case 'ready': {
      if (!READY.includes(s.phase)) return 'Nothing to be ready for just now.';
      if (typeof a.on !== 'boolean') return 'That was not a valid move.';
      if (s.ready[seat] === a.on) return;
      s.ready[seat] = a.on; ctx.emit('ready', { count: s.ready.filter(Boolean).length }); if (!waiting(s).length) advance(s, ctx); return;
    }
    case 'reach': { const no = open('reach'); if (no) return no; if (a.relic !== 'none' && !floorIds(s.floor).includes(a.relic)) return 'That relic is not on this floor.'; return lock(a.relic); }
    case 'vote': { const no = open('vote'); if (no) return no; if (typeof a.deeper !== 'boolean') return 'Vote deeper or up.'; return lock(a.deeper); }
    case 'throw': { const no = open('throw'); if (no) return no; if (!s.bags[seat].includes(a.relic)) return 'That relic is not in your bag.'; return lock({ kind: 'throw', relic: a.relic }); }
    case 'nothing': { const no = open('throw'); if (no) return no; return lock({ kind: 'nothing' }); }
    case 'search': {
      const no = open('throw'); if (no) return no;
      if (s.searchUsed[seat]) return 'You have used your one Search.';
      if (!s.bags[seat].length) return 'You need a relic in your own bag before you can search.';
      if (!SEATS.includes(a.target) || a.target === seat) return 'Choose one of the other three.';
      return lock({ kind: 'search', target: a.target });
    }
    default: return 'You cannot do that.';
  }
}
const goodClaim = (n) => Number.isInteger(n) && n >= 0 && n <= C.CLAIM_MAX;

// ---------- views ----------
function voteShow(f) {
  const deeper = f.votes.filter(Boolean).length, up = 4 - deeper;
  return { deeper, up, goes: deeper >= 2 ? 'deeper' : 'up', line: deeper === 2 ? 'A tie. The temple decides: down.' : deeper > 2 ? 'Down we go.' : 'Up. Hold on to something.' };
}
function throwShow(s, h) {
  const nothing = h.choices.filter((c) => c.kind === 'nothing' || c.kind === 'empty').length, searching = h.searches.length > 0;
  return { fell: h.thrown.length, relics: s.dark ? null : R(h.thrown), nothing, searching, loadFrom: h.loadFrom, loadTo: h.afterThrows, line: [FELL[h.thrown.length], KEPT[nothing], searching ? 'And somebody wants to look in a bag.' : ''].filter(Boolean).join(' ') };
}
function searchShow(h, x, step) {
  const o = { searcher: x.searcher, target: x.target, bag: null, weight: null, gone: [], verdict: null };
  if (step === 'name') return o;
  Object.assign(o, { bag: R(x.bag), weight: x.weight, gone: x.gone });
  if (step === 'verdict') o.verdict = { correct: x.correct, payer: x.payer, relic: x.lost && relic(x.lost), already: x.already, coins: spoilOf(h, x) };
  return o;
}
function openBags(s, losses) {
  const w = s.bags.map(weigh), top = Math.max(...w);
  return SEATS.map((i) => ({ seat: i, weight: w[i], value: worth(s.bags[i]), heaviest: top > 0 && w[i] === top, relics: byWeight(s.bags[i]).map((id) => ({ ...relic(id), lost: losses ? s.show.lost[i].includes(id) : null })), thanks: losses ? s.result.thanks[i] : null, spoils: losses ? s.result.spoils[i] : null, banked: losses ? s.result.gained[i] : null }));
}
function showNow(s) {
  const h = s.hauls[s.hauls.length - 1], f = s.floors[s.floors.length - 1], step = s.step;
  switch (s.phase) {
    case 'grab': {
      const lit = step !== 'dark', dust = step === 'load' || step === 'crumble', lines = [];
      if (dust) { f.crumbled.forEach((id) => lines.push(`Hands met on the ${relic(id).name}! It crumbles.`)); if (!f.crumbled.length) lines.push(f.taken.length ? 'Clean hands. Suspiciously clean.' : 'Nobody took a thing. Are you all well?'); }
      if (s.dark && dust && !f.crumbled.length) lines[0] = 'Nothing crumbled. The dark keeps the rest to itself.';
      return { taken: lit && !s.dark ? R(f.taken) : null, crumbled: dust ? R(f.crumbled) : null, left: step === 'load' && !s.dark ? R(f.left) : null, lines, loadFrom: s.show.loadFrom, loadTo: step === 'load' ? loadOf(s) : null };
    }
    case 'talk': case 'vote': return { deeper: { floor: s.floor + 1, bonus: C.FLOOR_BONUS, hauls: s.floor + 1 }, up: { hauls: s.floor } };
    case 'voteReveal': return step === 'count' ? voteShow(f) : null;
    case 'throwReveal': return step === 'fall' ? throwShow(s, h) : null;
    case 'search': return { index: s.show.k + 1, count: h.searches.length, ...searchShow(h, h.searches[s.show.k], step) };
    case 'haul': return { strain: step === 'silence' ? null : +step[6], load: h.loadTo };
    case 'hold': return { clue: CLUES[h.clue], load: h.loadTo, frayed: step === 'fray' };
    case 'snap': {
      const n = step === 'crack' ? 0 : /^strand/.test(step) ? +step[6] + 1 : 4;
      return { line: s.show.line, load: h.loadTo, strands: s.strands.map((v, i) => (i < n ? v : null)), running: sum(s.strands.slice(0, n)), rope: n === 4 && step !== 'strand3' ? sum(s.strands) : null, bags: step === 'bags' || step === 'losses' ? openBags(s, step === 'losses') : null };
    }
    case 'surface': return { empty: s.show.empty, line: s.show.line, bags: step === 'bags' ? openBags(s, true) : null };
    case 'confession': return { page: s.show.page, pages: 3, outcome: s.result.outcome, strands: confessStrands(s), hands: s.show.page > 1 ? confessHands(s) : null, throws: s.show.page > 2 ? confessThrows(s) : null };
    case 'scores': return { outcome: s.result.outcome, gained: s.result.gained, total: s.total.slice(), lies: s.lies.slice(), order: SEATS.slice().sort((a, b) => s.total[b] - s.total[a] || a - b) };
    case 'final': return standings(s);
    default: return null;
  }
}
const confessStrands = (s) => ({
  planned: s.depth, rows: s.hauls.map((h) => ({ haul: h.n, from: h.from, rope: sum(h.strands), load: h.loadTo, result: h.held === null ? 'empty' : h.held ? h.clue : 'snap', frayed: h.frayed, cells: SEATS.map((i) => ({ claim: h.claims[i], truth: h.strands[i], lie: h.claims[i] !== h.strands[i] })) })),
});
const confessHands = (s) => s.floors.map((f) => ({
  floor: f.floor, reach: f.reach.map((id) => (id === 'none' ? { result: 'nothing', relic: null } : { result: f.taken.includes(id) ? 'got' : 'crumbled', relic: relic(id) })), left: R(f.left), votes: f.votes && f.votes.map((v) => (v ? 'deeper' : 'up')), went: f.votes ? (goesDeeper(f.votes) ? 'deeper' : 'up') : 'bottom',
}));
function confessThrows(s) {
  const rows = s.hauls.map((h) => ({ haul: h.n, from: h.from, loadFrom: h.loadFrom, loadTo: h.loadTo, weights: h.weights, choices: h.choices.map((c, i) => {
    const x = h.searches.find((y) => y.searcher === i);
    return { kind: c.kind, relic: c.kind === 'throw' ? relic(c.relic) : null, coins: s.result.outcome !== 'surface' ? 0 : c.kind === 'throw' ? C.THANKS * relic(c.relic).weight : x ? spoilOf(h, x) : 0, target: x ? x.target : null, correct: x ? x.correct : null, lost: R(h.searches.filter((y) => y.payer === i && y.lost).map((y) => y.lost)) };
  }) }));
  const l = s.hauls[s.hauls.length - 1], top = l ? Math.max(...l.weights) : 0;
  return { rows, hoarder: l ? { seats: SEATS.filter((i) => l.weights[i] === top), weight: top } : null };
}
const isCertain = (s) => (s.phase === 'argue' || s.phase === 'throw') && s.certain;
const loadShown = (s) => (s.phase === 'grab' && s.step !== 'load' ? s.show.loadFrom : loadOf(s));
function publicHistory(s) {
  const live = (list, phase, ok) => (s.phase === phase && !ok ? list.slice(0, -1) : list);
  return {
    floors: live(s.floors, 'grab', s.step === 'load').map((f) => ({ floor: f.floor, taken: s.dark ? null : R(f.taken), crumbled: R(f.crumbled), left: s.dark ? null : R(f.left), vote: f.votes && !(s.phase === 'voteReveal' && s.step === 'dark' && f.floor === s.floor) ? voteShow(f) : null })),
    hauls: s.hauls.filter((h) => h.shown).map((h) => { const t = throwShow(s, h), done = shownSearches(s, h);
      return { haul: h.n, from: h.from, loadFrom: h.loadFrom, loadTo: h.loadTo, fell: t.fell, relics: t.relics, nothing: t.nothing, searches: done.map((x) => ({ searcher: x.searcher, target: x.target, correct: x.correct, payer: x.payer, relic: x.lost && relic(x.lost) })), result: h.held === null ? null : h.held ? h.clue : 'snap' }; }),
  };
}
const publicPlayers = (s) => SEATS.map((i) => ({ seat: i, lantern: LANTERNS[i], claim: s.claims[i], banked: s.total[i], searchUsed: s.searchUsed[i], past: s.past && s.past[i] }));
// Why a lift cannot snap, said with public facts only (S is worked out from loads and clues everybody has seen)
const certainWhy = (s) => (!s.last ? `Every fresh rope holds at least ${C.ROPE_MIN}, so this lift cannot snap.` : s.last.clue === 'calm' && loadOf(s) <= s.last.load ? `It held ${s.last.load} with ${C.CALM_MIN} or more to spare. A fray takes only ${C.FRAY_LOSS}.` : `Even after the frays, this rope must hold at least ${s.safe}.`);
const TITLES = {
  deal: (s) => [`Expedition ${s.expedition} of ${C.EXPEDITIONS}`, timesOf(s) > 1 ? 'The last rope. Everything you bank on this trip counts twice.' : 'The rope is your four strands added together.'], claims: () => ['So you say', 'Four claims. Some of them may even be true.'],
  descend: (s) => [`Down to floor ${s.floor}`, 'Going down is always safe. Coming up is not.'], haggle: () => ['Who takes what?', 'Five relics, four of you. Make a deal.'],
  reach: () => ['Reach', 'Pick one relic in secret. Same pick, and it crumbles.'], grab: () => ['Hands in the dark', 'Let us see who kept the deal.'],
  talk: () => ['Deeper or up?', 'Talk it over. Two votes for deeper is enough.'], vote: () => ['Vote', 'In secret. Two for deeper, and down you go.'], voteReveal: () => ['The vote', 'Nobody has to say how they voted. Yet.'],
  argue: (s) => ['Argue', s.certain ? certainWhy(s) : s.floor === C.FLOORS ? 'The bottom. No vote, only up. Who is heavy, and who is lying?' : 'Who is heavy? Who is lying? Last chance to change your number.'], throw: (s) => ['Throw', `Secret for now. In daylight, a thrown relic pays ${timesOf(s) > 1 ? 'twice ' : ''}its weight in coins.`],
  throwReveal: () => ['Over the side', 'Listen for the thud.'], search: () => ['Search!', 'Every buckle open.'], haul: () => ['Will it hold?', 'Nobody breathe.'],
  hold: (s) => ['It holds', s.step === 'fray' ? 'Check your phone. Then watch the others.' : CLUES[s.last.clue].line], snap: (s) => ['SNAP', s.show.line], surface: (s) => ['Daylight', s.show.line],
  confession: (s) => ['Confession', ['What you said, and what was true.', 'Whose hands were where.', 'Who threw what, and who threw nothing.'][s.show.page - 1]],
  scores: (s) => [s.result.outcome === 'snap' ? 'What is left' : 'Safe at last', s.expedition < C.EXPEDITIONS ? s.expedition + 1 === C.EXPEDITIONS ? 'Next: the last trip. It counts twice!' : `Next: expedition ${s.expedition + 1} of ${C.EXPEDITIONS}.` : 'That was the last rope.'], final: () => ['The temple is closed', 'Count your treasure. Count your spoons.'],
};
function table(s) {
  const [title, line] = TITLES[s.phase](s), wait = waiting(s);
  return {
    phase: s.phase, step: s.step, waiting: wait, done: wait.length || LOCK.includes(s.phase) || READY.includes(s.phase) ? 4 - wait.length : null, turn: s.turn, title, line, darkShaft: s.dark,
    expedition: s.expedition, expeditions: C.EXPEDITIONS, times: timesOf(s), floor: s.floor, depth: s.depth, direction: s.up ? 'up' : 'down', haulsLeft: s.floor, certain: isCertain(s),
    load: loadShown(s), claimSum: s.claims[0] == null ? null : sum(s.claims), rope: { min: C.ROPE_MIN, max: C.ROPE_MAX, clues: [CLUES.calm, CLUES.creaking, CLUES.screaming] },
    lastHaul: s.last && { load: s.last.load, clue: CLUES[s.last.clue] },
    cage: s.dark ? null : R(byWeight(s.phase === 'grab' && s.step !== 'load' ? s.floors.slice(0, -1).flatMap((f) => f.taken) : s.bags.flat())),
    shaft: [1, 2, 3, 4].map((n) => ({ floor: n, material: MATERIALS[n - 1].toLowerCase(), visited: n <= s.depth, relics: floorIds(n).map((id) => ({ ...relic(id), status: shownStatus(s, id) })) })),
    players: publicPlayers(s), history: publicHistory(s), show: showNow(s),
  };
}
// Before the crumble step, a crumbling relic still stands on its plinth.
// In Dark Shaft all five plinths go black together, and afterwards only the crumbled relics are told apart.
function shownStatus(s, id) {
  const v = s.status[id] || 'there';
  if (s.dark && s.phase === 'grab' && +id[0] === s.floor && (v !== 'crumbled' || s.step === 'dark' || s.step === 'taken')) return 'unknown';
  return s.dark && (v === 'taken' || v === 'left') ? 'unknown' : v;
}

const PROMPTS = {
  deal: (s, i) => (s.locked[i] ? 'Posted. Waiting for the others.' : `Your strand is truly ${s.strands[i]}. What will you tell them?`), claims: () => 'Look at the table.', descend: () => 'Look at the table.', haggle: () => 'Who takes what? Talk.',
  reach: () => 'Reach for one relic', talk: () => 'Deeper or up? Talk.', vote: () => 'Deeper, or up?', argue: (s) => (s.certain ? 'This lift cannot snap. Relax, or pretend to.' : 'Somebody is heavy. Argue.'), throw: () => 'What goes over the side?',
  confession: () => 'The temple is telling. Look at the table.', scores: () => 'Treasure banked', final: () => 'The temple is closed',
};
function phone(s, i) {
  const w = waiting(s), locked = LOCK.includes(s.phase) && s.locked[i] != null, bag = byWeight(s.bags[i]), revealed = s.result && !['deal', 'final'].includes(s.phase);
  const v = {
    phase: s.phase, step: s.step, yourMove: w.includes(i), turn: s.turn, prompt: locked && s.phase !== 'deal' ? 'Locked in. Eyes on the table.' : (PROMPTS[s.phase] || (() => 'Look at the table.'))(s, i), locked, expedition: s.expedition, expeditions: C.EXPEDITIONS, times: timesOf(s),
    you: { seat: i, lantern: LANTERNS[i], strand: s.strands[i], claim: s.phase === 'deal' ? s.posts[i] : s.claims[i], bag: R(bag), bagWeight: weigh(bag), bagValue: worth(bag), thanks: thanksOf(s, i), spoils: spoilsOf(s, i), banked: s.total[i], searchUsed: s.searchUsed[i], news: s.news[i] },
    players: publicPlayers(s), load: loadShown(s), claimSum: s.claims[0] == null ? null : sum(s.claims), floor: s.floor, haulsLeft: s.floor, lastHaul: s.last && { load: s.last.load, clue: s.last.clue },
    canClaim: TALK.includes(s.phase), ready: READY.includes(s.phase) ? s.ready[i] : null, readyCount: READY.includes(s.phase) ? s.ready.filter(Boolean).length : null, certain: isCertain(s), ask: null, result: null,
  };
  if (s.phase === 'haggle' || s.phase === 'reach') v.ask = { relics: R(floorIds(s.floor)) };
  if (s.phase === 'talk' || s.phase === 'vote') v.ask = showNow(s);
  if (s.phase === 'throw') v.ask = { canThrow: bag.length > 0, canSearch: !s.searchUsed[i] && bag.length > 0, whyNoSearch: s.searchUsed[i] ? 'You have used your one Search.' : bag.length ? null : 'Your bag is empty.', targets: SEATS.filter((x) => x !== i) };
  if (s.phase === 'grab' && s.step === 'load') { const f = s.floors[s.floors.length - 1], id = f.reach[i]; v.result = id === 'none' ? { kind: 'nothing', relic: null, text: 'You took nothing.' } : f.taken.includes(id) ? { kind: 'got', relic: relic(id), text: `You got the ${relic(id).name}.` } : { kind: 'crumbled', relic: relic(id), text: `Hands met. The ${relic(id).name} crumbled.` }; }
  if (s.phase === 'search' && s.step === 'verdict') { const x = s.hauls[s.hauls.length - 1].searches[s.show.k]; if (x.payer === i) v.result = { kind: 'paid', relic: x.lost && relic(x.lost), text: x.lost ? `You lost the ${relic(x.lost).name}.` : x.already ? 'Caught again. You have already paid.' : 'You had nothing left to lose.' }; else if (x.searcher === i && x.correct) { const n = spoilOf(s.hauls[s.hauls.length - 1], x); v.result = { kind: 'right', coins: n, text: n ? `Right! In daylight that pays you ${n}${timesOf(s) > 1 ? ' x 2' : ''} ${n === 1 ? 'coin' : 'coins'}.` : 'Right! But there was nothing left to take.' }; } }
  if (s.phase === 'hold' && s.step === 'fray') { const n = s.news[i]; v.result = { kind: 'news', ...n, text: n.frayed ? `Your strand frayed: ${n.from} to ${n.to}.` : `Your strand did not fray. Still ${n.to}.` }; }
  if (revealed && s.phase !== 'final') v.result = { kind: s.result.outcome, lost: R(s.result.lost[i]), kept: R(s.result.kept[i]), thanks: s.result.thanks[i], spoils: s.result.spoils[i], times: s.result.times, banked: s.result.gained[i], total: s.total[i], lies: ['confession', 'scores'].includes(s.phase) ? s.lies[i] : null, heaviest: s.result.heaviest[i] };
  if (s.phase === 'final') { const t = standings(s), me = t.order.find((o) => o.seat === i); v.result = { kind: 'final', ...me, won: t.winners.includes(i), shared: t.winners.length > 1, awards: t.awards.filter((a) => a.seats.includes(i)) }; }
  return v;
}

function over(s) {
  if (s.phase !== 'final') return null;
  const t = standings(s), n = t.winners.map((i) => s.names[i]), w = t.order[0], liar = t.awards.find((a) => a.key === 'liar'), lead = w.score - t.order[1].score;
  const who = n.length > 1 ? n.slice(0, -1).join(', ') + ' and ' + n[n.length - 1] : n[0];
  const headline = w.score === 0 ? (n.length === 4 ? 'Nobody banked a coin. All four share the shame' : `Nobody banked a coin. ${who} lied least`) : n.length > 1 ? `${who} share the treasure` : t.decidedBy === 'lies' ? `${who} wins by telling fewer lies` : t.decidedBy === 'best' ? `${who} wins on one glorious haul`
    : liar && liar.seats.includes(w.seat) ? `${who} told the tallest tales and won anyway` : lead >= 25 ? `${who} strolls off with the temple` : lead <= 3 ? `${who} wins by a teacup` : `${who} climbs out richest`;
  return { headline, detail: t.order.map((o) => `${s.names[o.seat]} ${o.score}`).join(', '), winners: t.winners };
}

// ---------- robots: self-interested liars who see only their own phone ----------
function ropeGuess(v) { // last clue if there is one, otherwise half believe what everybody says
  const l = v.lastHaul;
  if (l) return l.load + { calm: 8, creaking: 3.5, screaming: 0.5 }[l.clue] - 3.5;
  return v.you.strand + sum(v.players.filter((p) => p.seat !== v.you.seat).map((p) => (5 + p.claim) / 2));
}
const near = (n, rng, by) => Math.max(0, Math.min(C.CLAIM_MAX, n + rng.range(-by, by)));
function weighted(list, weight, rng) { let r = rng.float() * sum(list.map(weight)); for (const x of list) { r -= weight(x); if (r < 0) return x; } return list[list.length - 1]; }
function bot(v, seat, rng) {
  if (!v || !v.yourMove) return null;
  const me = v.you, fib = () => near(me.strand, rng, rng.chance(0.2) ? 4 : 2);
  switch (v.phase) {
    case 'deal': return { type: 'post', claim: fib() };
    case 'argue': { // owns up to a fray (or invents one) only now and then
      const c = rng.chance(me.news && me.news.frayed ? 0.4 : 0.12) ? fib() : me.claim;
      return c !== me.claim ? { type: 'claim', claim: c } : { type: 'ready', on: true };
    }
    case 'reach': { // most of the time robots keep the share-out they "agreed", otherwise they grab
      if (rng.chance(0.72)) return { type: 'reach', relic: v.floor + '-' + (5 - ((me.seat + v.floor + v.expedition + v.claimSum) % 4)) };
      return { type: 'reach', relic: rng.chance(0.12) ? 'none' : weighted(v.ask.relics, (r) => r.value, rng).id };
    }
    case 'vote': {
      const behind = v.expedition > 1 && Math.max(...v.players.map((p) => p.banked)) - me.banked >= 12;
      return { type: 'vote', deeper: rng.chance([0, 0.85, 0.35, 0.15][v.floor] + (behind ? 0.12 : 0)) };
    }
    case 'throw': return botThrow(v, rng);
    default: return { type: 'ready', on: true };
  }
}
// The heavier your own bag, the more a snap would hurt, so the likelier you are to throw. Light bags would rather search.
function botThrow(v, rng) {
  const me = v.you, guess = ropeGuess(v);
  if (!me.bag.length || v.certain) return { type: 'nothing' };
  const danger = 1 / (1 + Math.exp((guess - v.load) / (v.lastHaul ? 1.3 : 2.2))), share = me.bagWeight / v.load, past = v.players[0].past;
  if (v.ask.canSearch && share < 0.3 && danger > 0.35 && rng.chance(past ? 0.5 : 0.25)) {
    const least = past && Math.min(...v.ask.targets.map((i) => v.players[i].past.threw));
    return { type: 'search', target: rng.pick(past ? v.ask.targets.filter((i) => v.players[i].past.threw === least) : v.ask.targets) }; // last time's hoarders first
  }
  // A thrown relic pays its weight in daylight, so a throw costs only the rest of its value. A small sacrifice is made more gladly.
  const cost = (r) => r.value - C.THANKS * r.weight, need = (v.load - guess + 2) / 3, enough = me.bag.filter((r) => r.weight >= need).sort((a, b) => cost(a) - cost(b) || b.weight - a.weight);
  const r = enough[0] || me.bag.slice().sort((a, b) => b.weight - a.weight || a.value - b.value)[0];
  return rng.chance(danger * (2 * share + 0.4 / (1 + cost(r)))) ? { type: 'throw', relic: r.id } : { type: 'nothing' };
}

module.exports = {
  init(ctx) {
    const z = () => [0, 0, 0, 0];
    const s = { names: ctx.players.map((p) => p.name), dark: false, expedition: 0, turn: 0, phase: 'start', step: null, total: z(), banks: [], lies: z(), gap: z(), pockets: z(), given: z(), fumbles: z(), past: null, searchUsed: [false, false, false, false], certain: false, ready: [false, false, false, false], locked: none() };
    deal(s, ctx); return s;
  },
  action: act, timeout: (s, name, ctx) => { if (name === s.phase) advance(s, ctx); }, table, phone, over, bot,
  rules: { C, MS, relic, floorIds, weigh, worth, rollStrands, resolveReach, goesDeeper, clueFor, nextSafe, snapLosses, judge, standings, ropeGuess },
};
