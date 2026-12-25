'use strict';
// The Cathedral of Saint Nobody. All rules live here; see VIEWS.md for what each screen receives.

const CONFIG = {
  rounds: 8, startCoins: 6, lovePay: 4, loatheCost: 2, whimPay: 6, maxBribe: 4, plaquePay: 3,
  sandPay: 2, cracksPerSand: 1, miraclePay: 2, miracleRepair: 2, collapseAt: 8, cracksAfterCollapse: 2,
  guiltyFine: 3, wrongfulFine: 2, tiedFee: 2,
  haggleMs: 60000, lateMs: 10000, lateResets: 3, talkMs: 60000, idleAfterMs: 30000,
};
// How long a decision may take before a fair default is made, so that nobody can freeze the game.
const LIMIT = { patron: 180000, teach: 180000, build: 120000, sacks: 120000, rubble: 90000, inspect: 90000, declare: 90000, inquestTeach: 150000, vote: 120000 };
const SHOW = { round: 4000, storey: 5500, cloth: 2200, sack: 1300, count: 4500, miracle: 5500, collapse: 6000, rubbleFall: 3500, announce: 5000,
  votes: 4500, ledgerRound: 900, ledger: 3000, stamp: 4500, coins: 4500, noSand: 5000, purses: 4500, patron: 4000, glow: 450, ornaments: 2400, whim: 5000, totals: 6000 };

const SEATS = [0, 1, 2, 3];
const ORNAMENTS = ['bell', 'gargoyle', 'window', 'saint', 'organ', 'goat'];
const NAMES = { bell: ['Bell', 'bells'], gargoyle: ['Gargoyle', 'gargoyles'], window: ['Window', 'windows'], saint: ['Saint statue', 'saint statues'], organ: ['Organ', 'organs'], goat: ['Goat', 'goats'] };
const ROOMS = ['Loft', 'Gallery', 'Chancel', 'Cloister', 'Antechamber', 'Vestry', 'Balcony', 'Oratory', 'Mezzanine', 'Upstairs Crypt', 'Belvedere', 'Second-Best Chapel'];
const SAINTS = ['Odo', 'Gudrun', 'Bartholomeek', 'Philippa', 'Ignatius-ish', 'Ethelfluff', 'Cuthbertina', 'Norbert', 'Hildegund', 'Pancake', 'Wilfrid', 'Ermintrude', 'Bruno', 'Quentina', 'Mildred', 'Humphrey'];
const EPITHETS = ['Damp', 'Unconvinced', 'Punctual', 'Slightly Taller', 'Easily Startled', 'Reluctant', 'Well-Upholstered', 'Misquoted', 'Overdressed', 'Lost', 'Patient-Until-Tuesday', 'Loud', 'Unavailable', 'Twice-Buried', 'Moderately Holy', 'Borrowed', 'Suspiciously Clean', 'Draughty', 'Often Interrupted', 'Forgiven'];
const SAND_LINES = ['All mortar. A miracle, and frankly a shock.', 'One sack of sand. Somebody feels very clever.', 'Two sacks of sand. It is practically a beach.', 'Three sacks of sand. One of you is very lonely.', 'Four sacks of sand. At last, teamwork.'];
const WARNINGS = { 5: 'The pigeons have left.', 6: 'Please do not lean on anything.', 7: 'Please do not sneeze.' };
const COLLAPSE_LINES = ['It was like that when we got here.', 'The architect has asked not to be named.', 'Structurally, it was a bold idea.', 'The good news is that there is more sky.'];
const VERDICTS = {
  guilty: ['GUILTY', 'Guilty. There is sand in every pocket.'],
  wrongful: ['WRONGFULLY CONDEMNED', 'Innocent! Well, more innocent than somebody.'],
  tied: ['HOPELESSLY DIVIDED', 'Hopelessly divided. The church will accept cash.'],
};
const NO_SAND = 'No sand was found. The bishop is bitterly disappointed.';

// ---------- patrons ----------
const up = (b) => b.storeys.filter((t) => t.kinds.length); // storeys that still carry something
const count = (b, k) => b.storeys.reduce((n, t) => n + t.kinds.filter((x) => x === k).length, 0);
const onTop = (b, k) => b.storeys.length > 0 && b.storeys[b.storeys.length - 1].kinds.includes(k);
const share = (b, x, y) => up(b).some((t) => t.kinds.includes(x) && t.kinds.includes(y));
const P = (key, name, loves, loathes, whim, line, test) => ({ key, name, loves, loathes, whim, line, test });
const PATRONS = [
  P('clang', 'Countess Clang', ['bell', 'gargoyle'], 'saint', 'An organ stands on the top storey at the end.', 'She has never knowingly been quiet.', (b) => onTop(b, 'organ')),
  P('drafty', 'Duke Drafty', ['bell', 'window'], 'goat', 'More saint statues than goats are standing.', 'A goat once ate his will.', (b) => count(b, 'saint') > count(b, 'goat')),
  P('superior', 'Mother Superior Superior', ['bell', 'saint'], 'gargoyle', 'A goat stands on the top storey at the end.', 'She had a vision. It had horns.', (b) => onTop(b, 'goat')),
  P('bleat', 'Baron Bleat', ['bell', 'goat'], 'organ', 'A goat and a window share a storey.', 'The goat must have a view.', (b) => share(b, 'goat', 'window')),
  P('grimace', 'Lady Grimace', ['gargoyle', 'window'], 'saint', 'A bell and an organ share a storey.', 'She likes a building that frowns back.', (b) => share(b, 'bell', 'organ')),
  P('grumbold', 'Maestro Grumbold', ['gargoyle', 'organ'], 'bell', 'More windows than bells are standing.', 'He considers bells to be showing off.', (b) => count(b, 'window') > count(b, 'bell')),
  P('hubris', 'Old Farmer Hubris', ['gargoyle', 'goat'], 'window', 'All six kinds of ornament are standing.', 'Hates windows. Insists on having one.', (b) => ORNAMENTS.every((k) => count(b, k) > 0)),
  P('glass', 'Sister Immaculata Glass', ['window', 'saint'], 'organ', 'The cathedral collapsed exactly once.', 'One collapse is an accident.', (b) => b.collapses === 1),
  P('pfeiff', 'Professor Pfeiff', ['window', 'organ'], 'gargoyle', 'At least two miracles happened.', 'A man of science, but he is keeping his options open.', (b) => b.miracles >= 2),
  P('prudence', 'Abbess Prudence', ['saint', 'organ'], 'goat', 'A gargoyle stands on the top storey at the end.', 'It is to frighten the goats.', (b) => onTop(b, 'gargoyle')),
  P('barnaby', 'Brother Barnaby', ['saint', 'goat'], 'window', 'Two storeys directly on top of each other both have a bell.', 'He is slightly deaf and will not admit it.', (b) => b.storeys.some((t, i) => i > 0 && t.kinds.includes('bell') && b.storeys[i - 1].kinds.includes('bell'))),
  P('wobble', 'Lord Wobble', ['organ', 'goat'], 'bell', 'The crack meter finishes at 5 or more.', 'He has insured the building.', (b) => b.cracks >= 5),
];
// Can the wish still come true from building b if r (1 or more) whole rounds are still to come, whatever they offer? A wish that is not listed always can.
const spread = (b, x, y) => count(b, x) - count(b, y); // one round can move it by one at most, by building or by a fall
const STILL = {
  drafty: (b, r) => spread(b, 'saint', 'goat') + r > 0,
  grumbold: (b, r) => spread(b, 'window', 'bell') + r > 0,
  hubris: (b, r) => ORNAMENTS.filter((k) => !count(b, k)).length <= 2 * r,
  glass: (b, r) => b.collapses === 1 || (b.collapses === 0 && b.cracks + 4 * r * CONFIG.cracksPerSand >= CONFIG.collapseAt),
  pfeiff: (b, r) => b.miracles + r >= 2,
  barnaby: (b, r) => r > 1 || onTop(b, 'bell') || patronBy('barnaby').test(b),
  wobble: (b, r) => r > 1 || b.cracks > 0,
};
const patronBy = (key) => PATRONS.find((p) => p.key === key);
// The standing ornaments that a wish is about, to light at payday
const topOnly = (k) => (o, b) => o.kind === k && o.at === b.storeys.length - 1, both = (x, y) => (o, b) => [x, y].includes(o.kind) && b.storeys[o.at].kinds.includes(x) && b.storeys[o.at].kinds.includes(y), either = (x, y) => (o) => o.kind === x || o.kind === y;
const ABOUT = {
  clang: topOnly('organ'), superior: topOnly('goat'), prudence: topOnly('gargoyle'), drafty: either('saint', 'goat'), grumbold: either('window', 'bell'), bleat: both('goat', 'window'), grimace: both('bell', 'organ'),
  hubris: (o, b) => !b.storeys.slice(0, o.at).some((t) => t.kinds.includes(o.kind)),
  barnaby: (o, b) => o.kind === 'bell' && [o.at - 1, o.at + 1].some((i) => b.storeys[i] && b.storeys[i].kinds.includes('bell')),
};
const legalPatrons = (set) => ORNAMENTS.every((k) => set.filter((i) => PATRONS[i].loves.includes(k)).length <= 2);
function dealPatrons(rng) { for (;;) { const set = rng.shuffle(PATRONS.map((_, i) => i)).slice(0, 4); if (legalPatrons(set)) return set; } }
function makeOffers(rng) {
  const out = [];
  for (const n of [3, 3, 2]) { const o = rng.shuffle(ORNAMENTS); for (let i = 0; i < n; i++) { const skip = [o[2 * i], o[2 * i + 1]]; out.push(rng.shuffle(ORNAMENTS.filter((k) => !skip.includes(k)))); } }
  return out;
}

// ---------- helpers ----------
const isSeat = (x) => Number.isInteger(x) && x >= 0 && x < 4;
const now = (s) => s.history[s.history.length - 1] || null; // this round's record
const building = (s) => ({ storeys: s.storeys.map((t) => ({ kinds: t.ornaments.filter((o) => o.standing).map((o) => o.kind) })), cracks: s.cracks, collapses: s.collapses, miracles: s.miracles });
const patronOf = (s, i) => PATRONS[s.players[i].patron];
const markOf = (p, kind) => (p.loves.includes(kind) ? 'love' : p.loathes === kind ? 'loathe' : null);
const worthOf = (p, kind) => ({ love: CONFIG.lovePay, loathe: -CONFIG.loatheCost })[markOf(p, kind)] || 0;
const pending = (s) => s.history.filter((h) => h.round > s.ledgerFrom && h.sacks); // rounds in the ledger
const ledgerTotals = (s) => SEATS.map((i) => pending(s).filter((h) => h.sacks[i] === 'sand').length);
const bribeTotal = (s, kind) => s.bribes.reduce((n, b) => n + (b && b.kind === kind ? b.amount : 0), 0);
// donor plaques: whoever paid for an ornament has their name on it, and is paid at the end if it still stands. Everybody saw the bribe, so this is public.
const donated = (o, seat) => (o.donors || []).includes(seat);
const plaquesOf = (s, seat) => s.storeys.flatMap((t) => t.ornaments.map((o, side) => ({ round: t.round, side, kind: o.kind, on: o.standing && donated(o, seat) }))).filter((x) => x.on).map(({ round, side, kind }) => ({ round, side, kind, coins: CONFIG.plaquePay }));
// Every way in which this round can still end, from what the whole table knows and this player's own sack; so the answer gives nothing away
function endings(s, seat) {
  const b = building(s), h = now(s); if (!h) return [b];
  const drop = (x) => { const t = x.storeys[x.storeys.length - 1]; return t && t.kinds.length ? t.kinds.map((_, i) => ({ ...x, storeys: [...x.storeys.slice(0, -1), { kinds: t.kinds.filter((_k, j) => j !== i) }] })) : [x]; };
  if (s.phase === 'rubble') return drop(b);
  let list = [b];
  if (['round', 'haggle', 'build'].includes(s.phase)) list = s.offer.flatMap((x, i) => s.offer.slice(i + 1).map((y) => ({ ...b, storeys: [...b.storeys, { kinds: [x, y] }] })));
  if (h.sand == null) { // sacks still to be counted; mortar is always opened first, so one open sack of sand gives away the rest
    const open = s.phase === 'reveal' ? s.step : 0, sand = open ? Math.max(0, open - h.sacks.filter((x) => x === 'mortar').length) : 0, own = s.sacks[seat], base = s.cracks - sand * CONFIG.cracksPerSand;
    const least = sand ? sand + 4 - open : own === 'sand' ? 1 : 0, most = sand ? least : Math.min(4 - open, own === 'mortar' ? 3 : 4), out = [];
    for (let n = least; n <= most; n++) for (const x of list) out.push(n ? { ...x, cracks: base + n * CONFIG.cracksPerSand } : { ...x, cracks: Math.max(0, base - CONFIG.miracleRepair), miracles: x.miracles + 1 });
    list = out;
  }
  return list.flatMap((x) => (x.cracks < CONFIG.collapseAt ? [x] : drop({ ...x, storeys: x.storeys.slice(0, -1), cracks: CONFIG.cracksAfterCollapse, collapses: x.collapses + 1 })));
}
function wishState(s, seat) { // 'sure': true, and nothing can undo it, 'now': true so far, 'open': not yet, 'lost': it cannot come true any more
  const p = patronOf(s, seat), left = CONFIG.rounds - s.round, ends = endings(s, seat), can = left ? STILL[p.key] || (() => true) : p.test;
  if (!ends.some((b) => can(b, left))) return 'lost';
  if (!p.test(building(s))) return 'open';
  return (left ? p.key === 'pfeiff' : ends.every((b) => p.test(b))) ? 'sure' : 'now';
}
function wishGlow(s, seat) {
  const b = building(s), about = ABOUT[patronOf(s, seat).key]; if (!about) return [];
  return s.storeys.flatMap((t, at) => t.ornaments.map((o, side) => ({ round: t.round, side, kind: o.kind, at, on: o.standing }))).filter((o) => o.on && about(o, b)).map(({ round, side, kind }) => ({ round, side, kind }));
}
const firstInquest = (s) => s.inquests.length === 0;

function waiting(s) {
  switch (s.phase) {
    case 'patron': case 'teach': case 'inquestTeach': case 'talk': return SEATS.filter((i) => !s.ready[i]);
    case 'haggle': return SEATS.filter((i) => i !== s.master && !s.ready[i]);
    case 'build': case 'rubble': case 'inspect': case 'declare': return [s.master];
    case 'sacks': return SEATS.filter((i) => s.sacks[i] == null);
    case 'vote': return SEATS.filter((i) => !s.voted[i]);
    default: return [];
  }
}

// ---------- the flow ----------
function go(s, ctx, phase, ms) { s.phase = phase; s.step = 0; s.ready = [false, false, false, false]; ctx.timer(ms, phase); }

function startRound(s, ctx) {
  s.round++; s.master = (s.firstMaster + s.round - 1) % 4;
  s.offer = s.offers[s.round - 1]; s.bribes = [null, null, null, null]; s.sacks = [null, null, null, null]; s.resets = 0; s.woken = [];
  s.mortarSide = SEATS.map(() => (ctx.rng.chance(0.5) ? 'left' : 'right'));
  s.history.push({ round: s.round, master: s.master, offer: s.offer.slice(), name: null, built: null, bribes: [], sacks: null, sand: null, miracle: false, collapse: false, lost: [], inspect: null, exposed: false });
  go(s, ctx, 'round', SHOW.round);
  ctx.emit('round', { round: s.round, master: s.master, offer: s.offer });
}
function toBuild(s, ctx) { go(s, ctx, 'build', LIMIT.build); ctx.emit('sealed', {}); }
function doBuild(s, ctx, kinds) {
  const h = now(s), m = s.players[s.master];
  kinds = s.offer.filter((k) => kinds.includes(k));
  h.name = s.names[s.round - 1]; h.built = kinds;
  h.bribes = SEATS.filter((i) => s.bribes[i]).map((i) => ({ seat: i, kind: s.bribes[i].kind, amount: s.bribes[i].amount, paid: kinds.includes(s.bribes[i].kind) }));
  for (const b of h.bribes) if (b.paid) { s.players[b.seat].purse -= b.amount; s.players[b.seat].bribesPaid += b.amount; m.purse += b.amount; m.bribesGot += b.amount; }
  s.storeys.push({ round: s.round, name: h.name, wall: s.walls[s.round - 1], ornaments: kinds.map((kind) => ({ kind, standing: true, donors: h.bribes.filter((b) => b.paid && b.kind === kind).map((b) => b.seat) })) });
  go(s, ctx, 'storey', SHOW.storey);
  ctx.emit('storey', { round: s.round, name: h.name, built: kinds, bribes: h.bribes });
}
function closeSacks(s, ctx) { // everybody has sent: the secret part is settled now, the public part is counted out slowly
  const h = now(s);
  h.sacks = s.sacks.slice();
  SEATS.forEach((i) => { if (h.sacks[i] === 'sand') { s.players[i].purse += CONFIG.sandPay; s.players[i].lifetimeSand++; } });
  go(s, ctx, 'reveal', SHOW.cloth); ctx.emit('shuffle', {});
}
function revealStep(s, ctx) { // steps 1 to 4 open a sack, mortar first; step 5 is the count
  const h = now(s), sand = h.sacks.filter((x) => x === 'sand').length;
  s.step++;
  if (s.step <= 4) {
    const kind = s.step <= 4 - sand ? 'mortar' : 'sand';
    if (kind === 'sand') s.cracks += CONFIG.cracksPerSand;
    ctx.emit('sack', { n: s.step, kind, cracks: s.cracks });
    return ctx.timer(SHOW.sack, 'reveal');
  }
  if (s.step === 5) {
    h.sand = sand;
    if (sand === 0) { h.miracle = true; s.miracles++; s.cracks = Math.max(0, s.cracks - CONFIG.miracleRepair); s.players.forEach((p) => { p.purse += CONFIG.miraclePay; }); ctx.emit('miracle', { cracks: s.cracks }); } else ctx.emit('count', { sand, cracks: s.cracks });
    return ctx.timer(sand ? SHOW.count : SHOW.miracle, 'reveal');
  }
  if (s.cracks >= CONFIG.collapseAt) {
    h.collapse = true; s.collapseLine = s.collapseLines[s.collapses % s.collapseLines.length];
    go(s, ctx, 'collapse', SHOW.collapse);
    return ctx.emit('collapse', { round: s.storeys[s.storeys.length - 1].round });
  }
  afterRubble(s, ctx);
}
function afterCollapse(s, ctx) {
  const h = now(s), fallen = s.storeys.pop();
  s.collapses++; s.cracks = CONFIG.cracksAfterCollapse;
  h.lost = fallen.ornaments.filter((o) => o.standing).map((o) => ({ round: fallen.round, kind: o.kind }));
  const below = s.storeys[s.storeys.length - 1], left = below ? below.ornaments.filter((o) => o.standing) : [];
  if (left.length > 1) return go(s, ctx, 'rubble', LIMIT.rubble);
  if (left.length === 1) return dropOne(s, ctx, left[0].kind);
  afterRubble(s, ctx);
}
function dropOne(s, ctx, kind) {
  const below = s.storeys[s.storeys.length - 1];
  below.ornaments.find((o) => o.standing && o.kind === kind).standing = false;
  now(s).lost.push({ round: below.round, kind });
  go(s, ctx, 'rubbleFall', SHOW.rubbleFall); ctx.emit('rubble', { round: below.round, kind });
}
function afterRubble(s, ctx) {
  const n = now(s).sand;
  if (n >= 1 && n <= 3) return go(s, ctx, 'inspect', LIMIT.inspect);
  endOfRound(s, ctx);
}
function announce(s, ctx, says) {
  const h = now(s), t = h.inspect.target;
  h.inspect.says = says;
  if (says !== 'nothing' && says !== h.sacks[t]) s.players[s.master].lies++;
  go(s, ctx, 'announce', SHOW.announce); ctx.emit('announce', { by: s.master, target: t, says });
}
function endOfRound(s, ctx) {
  if (!now(s).collapse) {
    if (s.round < CONFIG.rounds) return startRound(s, ctx);
    if (!ledgerTotals(s).some((n) => n > 0)) { pending(s).forEach((h) => { h.exposed = true; }); go(s, ctx, 'noSand', SHOW.noSand); return ctx.emit('noSand', {}); }
  }
  ctx.emit('inquest', { final: s.round === CONFIG.rounds });
  if (firstInquest(s)) return go(s, ctx, 'inquestTeach', LIMIT.inquestTeach);
  go(s, ctx, 'talk', CONFIG.talkMs);
}
function toVote(s, ctx) { s.votes = [null, null, null, null]; s.voted = [false, false, false, false]; go(s, ctx, 'vote', LIMIT.vote); ctx.emit('ballots', {}); }

function judge(votes, totals) { // pure: who is accused, what happens, which coins move (to -1 is the church)
  const tally = SEATS.map((i) => votes.filter((v) => v === i).length), top = Math.max(...tally), most = Math.max(...totals);
  const lead = SEATS.filter((i) => top > 0 && tally[i] === top), accused = lead.length === 1 ? lead[0] : null;
  let outcome, transfers;
  if (accused == null) { outcome = 'tied'; transfers = SEATS.map((from) => ({ from, to: -1, amount: CONFIG.tiedFee })); }
  else if (totals[accused] >= 1 && totals[accused] === most) { outcome = 'guilty'; transfers = SEATS.filter((i) => i !== accused).map((to) => ({ from: accused, to, amount: CONFIG.guiltyFine })); }
  else { outcome = 'wrongful'; transfers = SEATS.filter((i) => votes[i] === accused).map((from) => ({ from, to: accused, amount: CONFIG.wrongfulFine })); }
  const change = SEATS.map((i) => transfers.reduce((n, t) => n + (t.to === i ? t.amount : 0) - (t.from === i ? t.amount : 0), 0));
  return { tally, accused, outcome, transfers, change, totals, mostSand: SEATS.filter((i) => most > 0 && totals[i] === most) };
}
const VERDICT_STEPS = ['votes', 'ledger', 'stamp', 'coins'];
function startVerdict(s, ctx) {
  const rounds = pending(s);
  s.verdict = { votes: s.votes.slice(), rounds: rounds.map((h) => h.round), final: s.round === CONFIG.rounds, ...judge(s.votes, ledgerTotals(s)) };
  go(s, ctx, 'verdict', SHOW.votes); ctx.emit('votes', { votes: s.verdict.votes });
}
function verdictStep(s, ctx) {
  const v = s.verdict; s.step++;
  if (s.step === 1) { pending(s).forEach((h) => { h.exposed = true; }); ctx.timer(SHOW.ledger + SHOW.ledgerRound * v.rounds.length, 'verdict'); return ctx.emit('ledger', { rounds: v.rounds.length }); }
  if (s.step === 2) { ctx.timer(SHOW.stamp, 'verdict'); return ctx.emit('stamp', { outcome: v.outcome, accused: v.accused }); }
  if (s.step === 3) {
    SEATS.forEach((i) => { const p = s.players[i]; p.purse += v.change[i]; p.condemnedLast = v.accused === i; if (v.outcome === 'wrongful' && v.votes[i] === v.accused) p.wrongVotes++; });
    ctx.timer(SHOW.coins, 'verdict'); return ctx.emit('coins', { transfers: v.transfers });
  }
  s.inquests.push({ afterRound: s.round, rounds: v.rounds, votes: v.votes, accused: v.accused, outcome: v.outcome, totals: v.totals, change: v.change });
  s.ledgerFrom = s.round; s.verdict = null;
  if (s.round >= CONFIG.rounds) startPayday(s, ctx); else startRound(s, ctx);
}

// ---------- payday ----------
function settle(s) { // pure: what everybody is owed
  const b = building(s);
  return SEATS.map((seat) => {
    const p = patronOf(s, seat), loved = p.loves.map((kind) => ({ kind, count: count(b, kind), coins: count(b, kind) * CONFIG.lovePay }));
    const loathed = { kind: p.loathes, count: count(b, p.loathes), coins: count(b, p.loathes) ? -count(b, p.loathes) * CONFIG.loatheCost : 0 };
    const whim = p.test(b), purse = s.players[seat].purse;
    const ornaments = loved[0].coins + loved[1].coins + loathed.coins, whimCoins = whim ? CONFIG.whimPay : 0, mine = plaquesOf(s, seat).length;
    const plaques = { count: mine, coins: mine * CONFIG.plaquePay };
    return { seat, purse, loved, loathed, ornaments, plaques, whim, whimCoins, total: purse + ornaments + plaques.coins + whimCoins, lifetimeSand: s.players[seat].lifetimeSand };
  });
}
function rank(rows) { // best first; less lifetime sand breaks a tie; whoever is still level shares the place
  const before = (a, b) => b.total - a.total || a.lifetimeSand - b.lifetimeSand;
  return rows.slice().sort((a, b) => before(a, b) || a.seat - b.seat).map((r) => ({ ...r, place: 1 + rows.filter((q) => before(q, r) < 0).length }));
}
const PAY_STEPS = [{ kind: 'purses', seat: null }, ...SEATS.flatMap((seat) => [{ kind: 'patron', seat }, { kind: 'ornaments', seat }]), ...SEATS.map((seat) => ({ kind: 'whim', seat })), { kind: 'totals', seat: null }];
function glow(s, seat) {
  const p = patronOf(s, seat), out = [];
  for (const mark of ['love', 'loathe']) for (const t of s.storeys) t.ornaments.forEach((o, side) => { if (o.standing && markOf(p, o.kind) === mark) out.push({ round: t.round, side, kind: o.kind, coins: worthOf(p, o.kind) }); });
  return out;
}
function startPayday(s, ctx) { go(s, ctx, 'payday', SHOW.purses); ctx.emit('payday', PAY_STEPS[0]); }
function paydayStep(s, ctx) {
  s.step++;
  if (s.step >= PAY_STEPS.length) return portrait(s, ctx);
  const st = PAY_STEPS[s.step];
  ctx.timer(st.kind === 'ornaments' ? SHOW.ornaments + SHOW.glow * (glow(s, st.seat).length + plaquesOf(s, st.seat).length) : SHOW[st.kind], 'payday');
  ctx.emit('payday', st);
}
const TITLES = [['lifetimeSand', 'the Sandy'], ['lies', 'the Economical with the Truth'], ['wrongVotes', 'the Confidently Wrong'], ['bribesGot', 'the Extremely Approachable'], ['bribesPaid', 'the Generous']];
function giveTitles(players, rng) {
  const out = [null, null, null, null];
  for (const [key, title] of TITLES) {
    const free = SEATS.filter((i) => !out[i]), top = Math.max(0, ...free.map((i) => players[i][key]));
    if (top > 0) out[rng.pick(free.filter((i) => players[i][key] === top))] = title;
  }
  return out.map((t) => t || 'the Suspiciously Quiet');
}
const listNames = (n) => (n.length < 2 ? n[0] || '' : n.slice(0, -1).join(', ') + ' and ' + n[n.length - 1]);
function portrait(s, ctx) {
  const rows = rank(settle(s)), winners = rows.filter((r) => r.place === 1).map((r) => r.seat).sort(), best = rows[0].total;
  const titles = giveTitles(s.players, ctx.rng), names = winners.map((i) => s.names4[i]);
  const level = rows.filter((r) => r.total === best).length;
  s.final = { winners, titles, tieBreak: level > winners.length ? 'sand' : null, rows: rows.map((r) => ({ ...r, title: titles[r.seat] })),
    cathedral: winners.length === 1 ? `The Cathedral of Saint ${names[0]} ${titles[winners[0]]}` : `The Cathedral of Saints ${listNames(names)}` };
  s.phase = 'portrait'; s.step = 0; ctx.clearTimer(); ctx.emit('portrait', { winners });
}

// ---------- defaults when a decision runs out of time ----------
const AUTO = {
  round: (s, ctx) => go(s, ctx, 'haggle', CONFIG.haggleMs),
  storey: (s, ctx) => go(s, ctx, 'sacks', LIMIT.sacks),
  reveal: revealStep, collapse: afterCollapse, rubbleFall: afterRubble, announce: endOfRound, verdict: verdictStep, noSand: startPayday, payday: paydayStep,
};
const DEFAULTS = {
  patron: (s, ctx) => go(s, ctx, 'teach', LIMIT.teach),
  teach: startRound,
  haggle: toBuild,
  build(s, ctx) { const o = ctx.rng.shuffle(s.offer).sort((a, b) => bribeTotal(s, b) - bribeTotal(s, a)); doBuild(s, ctx, o.slice(0, 2)); },
  sacks(s, ctx) { s.sacks = s.sacks.map((x) => x || 'mortar'); closeSacks(s, ctx); },
  rubble(s, ctx) { dropOne(s, ctx, ctx.rng.pick(s.storeys[s.storeys.length - 1].ornaments.filter((o) => o.standing)).kind); },
  inspect(s, ctx) { const t = ctx.rng.pick(SEATS.filter((i) => i !== s.master)); now(s).inspect = { target: t, says: null, looked: false }; ctx.emit('inspect', { by: s.master, target: t }); announce(s, ctx, 'nothing'); },
  declare: (s, ctx) => announce(s, ctx, 'nothing'),
  inquestTeach: (s, ctx) => go(s, ctx, 'talk', CONFIG.talkMs),
  talk: toVote,
  vote: startVerdict,
};

// ---------- actions ----------
function action(s, seat, a, ctx) {
  if (!a || typeof a !== 'object' || typeof a.type !== 'string') return 'That was not a valid move.';
  if (a.phase !== undefined && a.phase !== s.phase) return 'Too late for that.'; // optional: a second tap must not answer the next question
  if (seat === -1) {
    if (a.type !== 'skip') return 'The table cannot do that.';
    if (Object.hasOwn(AUTO, s.phase)) return void AUTO[s.phase](s, ctx);
    if (s.phase === 'teach') return void startRound(s, ctx);
    return 'There is nothing to skip just now.';
  }
  if (!isSeat(seat)) return 'You do not have a chair here.';
  const late = 'Too late for that.', notYou = 'Only the Master Builder decides this.';
  switch (a.type) {
    case 'ready': {
      if (!['patron', 'teach', 'inquestTeach', 'talk'].includes(s.phase)) return late;
      if (s.ready[seat]) return 'You are already ready.';
      s.ready[seat] = true; ctx.emit('ready', { seat });
      if (s.ready.every(Boolean)) DEFAULTS[s.phase](s, ctx);
      return;
    }
    case 'setBribe': case 'withdrawBribe': case 'offerFinal': {
      if (s.phase !== 'haggle') return 'The haggling is over.';
      if (seat === s.master) return 'The Master Builder cannot bribe. Everybody else should be bribing you.';
      if (a.type === 'offerFinal') {
        if (s.ready[seat]) return 'You already said you are done.';
        s.ready[seat] = true; s.woken = s.woken.filter((i) => i !== seat); ctx.emit('final', { seat });
        if (!waiting(s).length) toBuild(s, ctx);
        return;
      }
      const old = s.bribes[seat];
      if (a.type === 'setBribe') {
        if (typeof a.ornament !== 'string' || !s.offer.includes(a.ornament)) return 'That ornament is not on offer.';
        if (!Number.isInteger(a.amount) || a.amount < 1 || a.amount > CONFIG.maxBribe) return `Offer 1 to ${CONFIG.maxBribe} coins.`;
        if (a.amount > s.players[seat].purse) return 'You do not have that many coins.';
        if (old && old.kind === a.ornament && old.amount === a.amount) return 'That is already your offer.';
        s.bribes[seat] = { kind: a.ornament, amount: a.amount }; ctx.emit('bribe', { seat, kind: a.ornament, amount: a.amount, changed: !!old });
      } else {
        if (!old) return 'You have no offer to withdraw.';
        s.bribes[seat] = null; ctx.emit('withdraw', { seat });
      }
      s.ready[seat] = false; s.woken = s.woken.filter((i) => i !== seat);
      // Nobody may slip in an offer that cannot be answered: neither in the last seconds, nor as the last one who is not done
      const left = ctx.timeLeft(), late = left != null && left < CONFIG.lateMs, others = SEATS.filter((i) => i !== s.master && i !== seat), wake = others.every((i) => s.ready[i]);
      if ((late || wake) && s.resets < CONFIG.lateResets) {
        s.resets++; if (late) ctx.timer(CONFIG.lateMs, 'haggle');
        if (wake) { others.forEach((i) => { s.ready[i] = false; }); s.woken = others; }
        ctx.emit('moreTime', { left: CONFIG.lateResets - s.resets });
      }
      return;
    }
    case 'build': {
      if (s.phase !== 'build') return late;
      if (seat !== s.master) return notYou;
      if (![a.a, a.b].every((k) => typeof k === 'string' && s.offer.includes(k))) return 'Choose from the four on offer.';
      if (a.a === a.b) return 'Choose two different ornaments.';
      return void doBuild(s, ctx, [a.a, a.b]);
    }
    case 'sack': {
      if (s.phase !== 'sacks') return late;
      if (s.sacks[seat] != null) return 'Your sack is already sealed.';
      if (a.side !== 'left' && a.side !== 'right') return 'Choose a sack.';
      s.sacks[seat] = a.side === s.mortarSide[seat] ? 'mortar' : 'sand'; ctx.emit('sealedSack', { seat });
      if (!waiting(s).length) closeSacks(s, ctx);
      return;
    }
    case 'rubble': {
      if (s.phase !== 'rubble') return late;
      if (seat !== s.master) return notYou;
      if (typeof a.ornament !== 'string' || !s.storeys[s.storeys.length - 1].ornaments.some((o) => o.standing && o.kind === a.ornament)) return 'That is not up there.';
      return void dropOne(s, ctx, a.ornament);
    }
    case 'inspect': {
      if (s.phase !== 'inspect') return late;
      if (seat !== s.master) return notYou;
      if (!isSeat(a.player)) return 'Choose a player.';
      if (a.player === seat) return 'You know what you sent.';
      now(s).inspect = { target: a.player, says: null, looked: true };
      go(s, ctx, 'declare', LIMIT.declare); ctx.emit('inspect', { by: seat, target: a.player });
      return;
    }
    case 'declare': {
      if (s.phase !== 'declare') return late;
      if (seat !== s.master) return notYou;
      if (a.says !== 'mortar' && a.says !== 'sand') return 'Announce mortar or sand.';
      return void announce(s, ctx, a.says);
    }
    case 'vote': {
      if (s.phase !== 'vote') return late;
      if (s.voted[seat]) return 'Your vote is already cast.';
      if (!isSeat(a.player)) return 'Choose a player.';
      if (a.player === seat) return 'You cannot blame yourself. Nobody would believe it.';
      s.votes[seat] = a.player; s.voted[seat] = true; ctx.emit('ballot', { seat });
      if (!waiting(s).length) startVerdict(s, ctx);
      return;
    }
    default: return 'That was not a valid move.';
  }
}

// ---------- views ----------
const DEAL = () => `You pay only if it is built. Then it carries your name: ${CONFIG.plaquePay} coins at the end if it still stands.`;
const RULES = () => { const { lovePay, loatheCost, whimPay, maxBribe, plaquePay, sandPay, miraclePay, miracleRepair, collapseAt, cracksAfterCollapse, guiltyFine, wrongfulFine, tiedFee } = CONFIG; return { lovePay, loatheCost, whimPay, maxBribe, plaquePay, sandPay, miraclePay, miracleRepair, collapseAt, cracksAfterCollapse, guiltyFine, wrongfulFine, tiedFee }; };
function teachPanels() {
  return [
    { key: 'haggle', title: 'Haggle', text: `Offer up to ${CONFIG.maxBribe} coins for one ornament. You pay only if it is built. Your name goes on it: ${CONFIG.plaquePay} coins if it stands at the end.` },
    { key: 'build', title: 'Build', text: 'The Master Builder picks two of the four. They become the next storey.' },
    { key: 'sacks', title: 'Sacks', text: `Sand: ${CONFIG.sandPay} coins for you, ${CONFIG.cracksPerSand} crack for everybody. All mortar: ${CONFIG.miraclePay} coins each, ${CONFIG.miracleRepair} cracks mended. At ${CONFIG.collapseAt} cracks the top falls.` },
    { key: 'open', title: 'Open one', text: 'The Master Builder looks inside one sack and tells us about it. Believe what you like.' },
  ];
}
function inquestLines(s) {
  return [
    s.round >= CONFIG.rounds && !now(s).collapse ? 'The building is finished. The bishop would like to blame somebody.' : 'The cathedral fell down. Somebody must be blamed.',
    'Argue. Then vote for whoever sent the most sand so far.',
    `Right? They pay the other three ${CONFIG.guiltyFine} coins each.`,
    `Wrong? Everyone who voted for them pays them ${CONFIG.wrongfulFine}.`,
    `Votes tied? All four pay the church ${CONFIG.tiedFee}.`,
    s.round >= CONFIG.rounds ? 'Then the purses are opened.' : 'Then the sand book is wiped clean.',
  ];
}
function publicRound(h, all) { // hides who sent what until a ledger has shown it
  const open = h.exposed || all, i = h.inspect && h.inspect.says ? h.inspect : null;
  return { round: h.round, master: h.master, offer: h.offer, name: h.name, built: h.built, bribes: h.bribes, sand: h.sand, miracle: h.miracle, collapse: h.collapse, lost: h.lost,
    said: i ? { by: h.master, target: i.target, says: i.says, honest: !open || i.says === 'nothing' ? null : i.says === h.sacks[i.target] } : null,
    exposed: open, senders: open && h.sacks ? SEATS.filter((x) => h.sacks[x] === 'sand') : null };
}
const evidence = (s) => s.history.filter((h) => h.round > s.ledgerFrom && h.sand != null).map((h) => publicRound(h, false));
const announcements = (s) => s.history.filter((h) => h.round > s.ledgerFrom && h.inspect && h.inspect.says).map((h) => ({ round: h.round, by: h.master, target: h.inspect.target, says: h.inspect.says }));
const patronCard = (p) => ({ key: p.key, name: p.name, line: p.line, loves: p.loves, loathes: p.loathes, whim: p.whim });

function table(s) {
  const wait = waiting(s), h = now(s), said = announcements(s);
  const v = {
    phase: s.phase, waiting: wait, round: s.round, rounds: CONFIG.rounds, master: s.round ? s.master : null, rules: RULES(),
    cracks: s.cracks, collapseAt: CONFIG.collapseAt, collapses: s.collapses, miracles: s.miracles, leanDir: s.collapses % 2 ? -1 : 1,
    storeys: s.storeys.map((t) => ({ round: t.round, name: t.name, wall: t.wall, ornaments: t.ornaments, sand: s.history[t.round - 1].sand, falling: false })),
    players: SEATS.map((seat) => { const last = said.filter((x) => x.target === seat).pop(); return { seat, master: s.round > 0 && seat === s.master, done: ['patron', 'teach', 'haggle', 'sacks', 'inquestTeach', 'talk', 'vote'].includes(s.phase) ? !wait.includes(seat) : false,
      note: last ? { round: last.round, by: last.by, says: last.says } : null, provenSand: s.history.filter((x) => x.exposed && x.sacks[seat] === 'sand').length, condemned: s.inquests.filter((q) => q.accused === seat).length }; }),
    history: s.history.map((x) => publicRound(x, false)), inquests: s.inquests,
  };
  const offers = () => s.offer.map((kind) => ({ kind, name: NAMES[kind][0], bribes: SEATS.filter((i) => s.bribes[i] && s.bribes[i].kind === kind).map((seat) => ({ seat, amount: s.bribes[seat].amount })), total: bribeTotal(s, kind) }));
  switch (s.phase) {
    case 'teach': v.panels = teachPanels(); break;
    case 'round': v.offers = offers(); break;
    case 'haggle': v.offers = offers(); v.warning = WARNINGS[s.cracks] || null; v.deal = DEAL(); v.haggle = { fullMs: CONFIG.haggleMs, lateMs: CONFIG.lateMs, resetsLeft: CONFIG.lateResets - s.resets, woken: s.woken }; break;
    case 'build': v.offers = offers(); v.idleAfterMs = CONFIG.idleAfterMs; v.limitMs = LIMIT.build; v.idleLine = 'The Master Builder is thinking expensively.'; break;
    case 'storey': v.offers = offers(); v.landed = { round: h.round, name: h.name, built: h.built, bribes: h.bribes, income: h.bribes.reduce((n, b) => n + (b.paid ? b.amount : 0), 0) }; break;
    case 'sacks': v.sent = s.sacks.map((x) => x != null); v.line = 'Mortar, naturally.'; break;
    case 'reveal': {
      const sand = h.sacks.filter((x) => x === 'sand').length, n = Math.min(4, s.step), counted = s.step >= 5;
      v.reveal = { opened: Array.from({ length: n }, (_, i) => (i < 4 - sand ? 'mortar' : 'sand')), counted, sand: counted ? sand : null, headline: counted ? (sand === 0 ? 'A MIRACLE' : sand === 1 ? '1 SACK OF SAND' : `${sand} SACKS OF SAND`) : null,
        line: counted ? SAND_LINES[sand] : null, miracle: counted && sand === 0, willCollapse: counted && s.cracks >= CONFIG.collapseAt };
      break;
    }
    case 'collapse': v.storeys[v.storeys.length - 1].falling = true; v.collapse = { round: s.storeys[s.storeys.length - 1].round, line: s.collapseLine, number: s.collapses + 1 }; break;
    case 'rubble': case 'rubbleFall': {
      const t = s.storeys[s.storeys.length - 1], top = h.lost.filter((l) => l.round === h.round), low = h.lost.filter((l) => l.round !== h.round);
      v.rubble = { round: t.round, name: t.name, ornaments: t.ornaments, fell: top, dropped: low.length ? low[0].kind : null, line: s.collapseLine }; break;
    }
    case 'inspect': v.inspection = { by: s.master, target: null, says: null }; break;
    case 'declare': case 'announce': v.inspection = { by: s.master, target: h.inspect.target, says: h.inspect.says }; break;
    case 'inquestTeach': case 'talk': case 'vote':
      v.inquest = { first: firstInquest(s), final: s.round >= CONFIG.rounds, lines: inquestLines(s), evidence: evidence(s), talkMs: CONFIG.talkMs };
      if (s.phase === 'vote') v.voted = s.voted; break;
    case 'verdict': {
      const x = s.verdict, step = s.step;
      v.verdict = { step: VERDICT_STEPS[step], final: x.final, votes: x.votes, tally: x.tally, accused: x.accused, evidence: evidence(s),
        ledger: step >= 1 ? { rounds: pending(s).map((q) => ({ round: q.round, sacks: q.sacks })), totals: x.totals, mostSand: x.mostSand, beatMs: SHOW.ledgerRound } : null,
        outcome: step >= 2 ? x.outcome : null, stamp: step >= 2 ? VERDICTS[x.outcome][0] : null, line: step >= 2 ? VERDICTS[x.outcome][1] : null,
        transfers: step >= 3 ? x.transfers : null, change: step >= 3 ? x.change : null };
      break;
    }
    case 'noSand': v.line = NO_SAND; break;
    case 'payday': {
      const st = PAY_STEPS[s.step], done = (kind, seat) => PAY_STEPS.findIndex((x) => x.kind === kind && x.seat === seat) <= s.step;
      v.payday = { step: st.kind, seat: st.seat, index: s.step, steps: PAY_STEPS.length, beatMs: SHOW.glow, glow: st.kind === 'ornaments' ? glow(s, st.seat) : [], plaqueGlow: st.kind === 'ornaments' ? plaquesOf(s, st.seat) : [], wishGlow: st.kind === 'whim' ? wishGlow(s, st.seat) : [],
        rows: settle(s).map((r) => {
          const p = done('patron', r.seat), o = done('ornaments', r.seat), w = done('whim', r.seat);
          return { seat: r.seat, purse: r.purse, patron: p ? patronCard(patronOf(s, r.seat)) : null, loved: o ? r.loved : null, loathed: o ? r.loathed : null, ornaments: o ? r.ornaments : null, plaques: o ? r.plaques : null, whim: w ? { text: patronOf(s, r.seat).whim, paid: r.whim, coins: r.whimCoins } : null,
            running: r.purse + (o ? r.ornaments + r.plaques.coins : 0) + (w ? r.whimCoins : 0) };
        }), leaders: null };
      if (st.kind === 'totals') v.payday.leaders = rank(settle(s)).filter((r) => r.place === 1).map((r) => r.seat);
      break;
    }
    case 'portrait':
      v.history = s.history.map((x) => publicRound(x, true));
      v.final = { ...s.final, rows: s.final.rows.map((r) => ({ ...r, patron: patronCard(patronOf(s, r.seat)) })) }; break;
  }
  return v;
}

function phone(s, seat) {
  const wait = waiting(s), h = now(s), me = s.players[seat], p = patronOf(s, seat), b = building(s), isMaster = s.round > 0 && seat === s.master;
  const mark = (kind) => ({ kind, name: NAMES[kind][0], mark: markOf(p, kind), worth: worthOf(p, kind) });
  const sacks = s.history.map((x) => ({ round: x.round, sack: x.sacks ? x.sacks[seat] : x.round === s.round ? s.sacks[seat] : null })).filter((x) => x.sack);
  const worth = (list) => list.reduce((n, t) => n + t.ornaments.reduce((m, o) => m + (o.standing ? worthOf(p, o.kind) : 0), 0), 0);
  const v = {
    phase: s.phase, yourMove: wait.includes(seat), round: s.round, rounds: CONFIG.rounds, master: s.round ? s.master : null, isMaster, rules: RULES(), cracks: s.cracks, collapseAt: CONFIG.collapseAt, collapses: s.collapses,
    me: { purse: me.purse, patron: patronCard(p), whimNow: p.test(b), wish: wishState(s, seat), standing: [...p.loves, p.loathes].map((k) => ({ ...mark(k), count: count(b, k) })), ornamentsNow: worth(s.storeys), topTwoNow: worth(s.storeys.slice(-2)),
      plaques: plaquesOf(s, seat).map(({ round, kind }) => ({ round, kind })), plaquesNow: plaquesOf(s, seat).length * CONFIG.plaquePay,
      sacks, sandSinceInquest: sacks.filter((x) => x.round > s.ledgerFrom && x.sack === 'sand').length, condemnedLast: me.condemnedLast,
      seen: s.history.filter((x) => x.master === seat && x.inspect && x.inspect.looked).map((x) => ({ round: x.round, target: x.inspect.target, truth: x.sacks[x.inspect.target], says: x.inspect.says, current: x.round > s.ledgerFrom })) },
    said: announcements(s),
  };
  const offers = () => s.offer.map((kind) => ({ ...mark(kind), bribes: SEATS.filter((i) => s.bribes[i] && s.bribes[i].kind === kind).map((x) => ({ seat: x, amount: s.bribes[x].amount })), total: bribeTotal(s, kind) }));
  switch (s.phase) {
    case 'patron': case 'teach': case 'inquestTeach': case 'talk': v.ready = s.ready[seat]; if (s.phase === 'talk') v.firstTrial = firstInquest(s); break;
    case 'round': v.offers = offers(); break;
    case 'haggle': v.offers = offers(); v.final = s.ready[seat]; v.woken = s.woken.includes(seat); v.myBribe = s.bribes[seat]; v.deal = DEAL(); v.limit = isMaster ? 0 : Math.max(0, Math.min(CONFIG.maxBribe, me.purse)); break;
    case 'build': v.offers = offers(); v.myBribe = s.bribes[seat]; break;
    case 'storey': v.paid = isMaster ? h.bribes.reduce((n, x) => n + (x.paid ? x.amount : 0), 0) : -h.bribes.reduce((n, x) => n + (x.paid && x.seat === seat ? x.amount : 0), 0) || 0; { const b = h.bribes.find((x) => x.paid && x.seat === seat); v.nameOn = b ? b.kind : null; } break;
    case 'sacks': v.sealed = s.sacks[seat] != null; v.sides = v.sealed ? null : { left: s.mortarSide[seat] === 'left' ? 'mortar' : 'sand', right: s.mortarSide[seat] === 'left' ? 'sand' : 'mortar' }; break;
    case 'rubble': v.choices = isMaster ? s.storeys[s.storeys.length - 1].ornaments.filter((o) => o.standing).map((o) => ({ ...mark(o.kind), donors: o.donors || [], keeps: worthOf(p, o.kind) + (donated(o, seat) ? CONFIG.plaquePay : 0) })) : null; break;
    case 'inspect': v.targets = isMaster ? SEATS.filter((i) => i !== seat) : null; break;
    case 'declare': v.target = h.inspect.target; v.beingOpened = h.inspect.target === seat; v.truth = isMaster ? h.sacks[h.inspect.target] : null; break;
    case 'announce': v.target = h.inspect.target; v.beingOpened = h.inspect.target === seat; break;
    case 'vote': v.firstTrial = firstInquest(s); v.voted = s.voted[seat]; v.targets = SEATS.filter((i) => i !== seat); break;
    case 'verdict': { const x = s.step >= 3 ? s.verdict : null; v.change = x ? x.change[seat] : null; v.outcome = x ? x.outcome : null; v.accused = x ? x.accused : null; break; }
    case 'portrait': { const r = s.final.rows.find((x) => x.seat === seat); v.final = { ...r, winners: s.final.winners, shared: s.final.winners.length > 1, cathedral: s.final.cathedral }; break; }
  }
  return v;
}

function over(s) {
  if (s.phase !== 'portrait') return null;
  const f = s.final, top = f.rows[0].total, who = listNames(f.winners.map((i) => s.names4[i])), share = f.winners.length > 1;
  const rest = f.rows.filter((r) => !f.winners.includes(r.seat)).map((r) => `${s.names4[r.seat]} ${r.total}`).join(', ');
  return { headline: f.cathedral, detail: `${who} ${share ? 'share the victory' : 'wins'} with ${top} coins${f.tieBreak ? ', having sent less sand' : ''}.${rest ? ' ' + rest + '.' : ''}`, winners: f.winners };
}

// ---------- robots ----------
const PERSONAS = ['greedy', 'cautious', 'vindictive'];
function botAs(persona, v, seat, rng) {
  switch (v.phase) {
    case 'patron': case 'teach': case 'inquestTeach': case 'talk': return { type: 'ready' };
    case 'haggle': {
      const liked = v.offers.filter((o) => o.mark === 'love');
      if (v.myBribe || !liked.length || v.limit < 1) return { type: 'offerFinal' };
      return { type: 'setBribe', ornament: rng.pick(liked).kind, amount: rng.range(1, Math.min(3, v.limit)) };
    }
    case 'build': { const o = rng.shuffle(v.offers).sort((a, b) => b.worth + b.total - a.worth - a.total); return { type: 'build', a: o[0].kind, b: o[1].kind }; }
    case 'sacks': {
      let p = 0.85;
      if (persona === 'cautious') p = v.me.sandSinceInquest >= 2 || v.cracks >= 6 ? 0 : 0.25;
      if (persona === 'vindictive') p = v.me.condemnedLast || v.me.topTwoNow <= 0 ? 0.75 : 0.2;
      const want = rng.chance(p) ? 'sand' : 'mortar';
      return { type: 'sack', side: v.sides.left === want ? 'left' : 'right' };
    }
    case 'rubble': return { type: 'rubble', ornament: rng.shuffle(v.choices).sort((a, b) => a.keeps - b.keeps)[0].kind };
    case 'inspect': return { type: 'inspect', player: rng.pick(v.targets) };
    case 'declare': return { type: 'declare', says: rng.chance(0.7) ? v.truth : v.truth === 'sand' ? 'mortar' : 'sand' };
    case 'vote': {
      const score = v.targets.map((t) => ({ t, n: rng.range(0, 1500) / 1000 + v.me.seen.filter((x) => x.current && x.target === t && x.truth === 'sand').length * 3
        + v.said.filter((x) => x.target === t && x.by !== seat).reduce((n, x) => n + (x.says === 'sand' ? 2 : x.says === 'mortar' ? -1 : 0), 0) }));
      return { type: 'vote', player: score.sort((a, b) => b.n - a.n)[0].t };
    }
    default: return null;
  }
}

module.exports = {
  init(ctx) {
    const rng = ctx.rng, deal = dealPatrons(rng), rooms = rng.shuffle(ROOMS), saints = rng.shuffle(SAINTS), epithets = rng.shuffle(EPITHETS);
    const s = {
      phase: 'patron', step: 0, round: 0, firstMaster: rng.int(4), master: 0, ready: [false, false, false, false],
      names4: ctx.players.map((p) => p.name),
      players: SEATS.map((i) => ({ purse: CONFIG.startCoins, patron: deal[i], lifetimeSand: 0, lies: 0, wrongVotes: 0, bribesGot: 0, bribesPaid: 0, condemnedLast: false })),
      offers: makeOffers(rng), offer: [], names: Array.from({ length: CONFIG.rounds }, (_, i) => `The ${rooms[i]} of Saint ${saints[i]} the ${epithets[i]}`),
      walls: [...rng.shuffle([0, 1, 2, 3]), ...rng.shuffle([0, 1, 2, 3])], collapseLines: rng.shuffle(COLLAPSE_LINES), collapseLine: null,
      bribes: [null, null, null, null], resets: 0, woken: [], sacks: [null, null, null, null], mortarSide: ['left', 'left', 'left', 'left'], votes: [null, null, null, null], voted: [false, false, false, false],
      cracks: 0, collapses: 0, miracles: 0, storeys: [], history: [], ledgerFrom: 0, inquests: [], verdict: null, final: null,
    };
    ctx.timer(LIMIT.patron, 'patron');
    return s;
  },
  action,
  timeout(s, name, ctx) {
    if (name !== s.phase) return;
    if (Object.hasOwn(AUTO, s.phase)) AUTO[s.phase](s, ctx); else if (Object.hasOwn(DEFAULTS, s.phase)) DEFAULTS[s.phase](s, ctx);
  },
  table, phone, over,
  bot: (v, seat, rng) => botAs(PERSONAS[PATRONS.findIndex((p) => p.key === v.me.patron.key) % 3], v, seat, rng),
  // for test.js
  CONFIG, ORNAMENTS, PATRONS, PERSONAS, TITLES, botAs, legalPatrons, dealPatrons, makeOffers, STILL, wishState, wishGlow, judge, settle, rank, giveTitles,
};
