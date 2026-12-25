'use strict';
// Nothing Here But Sand! All rules. See VIEWS.md for every view, action and event.
// Seats are 0..3, spots are 0..11, clues are 0..11 (feature * 2, plus 1 when it says "no").

const SEATS = [0, 1, 2, 3], ALL = 4095, DAYS = 3;
const VALUES = { standard: [6, 9, 12], long: [6, 9, 12, 15] };
const FINDER_BONUS = [2, 3, 6, 7]; // by island: half the last islands' gold, so that whoever is behind can still win
const SIZE_MIN = 6, SIZE_MAX = 8, PAIR_MIN = 3, TRIPLE_MIN = 1, CHESTS_MIN = 6, FIT_MIN = 3, PITY_MIN = 4;
const T = { harbour: 60000, island: 8000, bottle: 45000, firstBottle: 75000, bottleGrace: 30000, delivery: 6000, gossip: 6000, scheme: 60000, dig: 20000, digGrace: 15000,
  march: 4000, dug: 4500, dugMany: 6000, dugBig: 7000, peek: 15000, lampsLit: 1600, speak: 15000, said: 4000, sunset: 3000,
  chest: 7000, clue: 3000, cluesEnd: 4500, bottlesDay: 10000, linesStart: 2500, unspoken: 2500, line: 3200, scores: 7000, award: 4200 };
const EPITHETS = ['the Punctual', 'the Moderately Feared', 'of the Good Biscuits', 'the Unsinkable So Far', 'the Well Moisturised', 'the Loud', 'Who Once Saw a Whale', 'the Suspiciously Calm'];
const SPOTS = [["Crab's Elbow", 200, 330, 'north', 'shore'], ["Widow's Bathtub", 520, 170, 'north', 'shore'], ["Gull's Regret", 1080, 170, 'north', 'shore'], ["Parson's Toe", 1400, 330, 'north', 'shore'],
  ['Mutton Hill', 620, 350, 'north', 'inland'], ["Hermit's Hammock", 980, 350, 'north', 'inland'], ['Soggy Biscuit', 390, 580, 'south', 'inland'], ['Lost Trousers', 670, 590, 'south', 'inland'],
  ["Admiral's Nap", 930, 590, 'south', 'inland'], ['Dizzy Goat', 1210, 580, 'south', 'inland'], ["Cook's Mistake", 560, 770, 'south', 'shore'], ['Barnacle Bottom', 1040, 770, 'south', 'shore']]
  .map(([name, x, y, side, coast], id) => ({ id, name, x, y, side, coast }));
const FEATURES = ['river', 'shore', 'palm', 'skull', 'campfire', 'cannon'], ICONS = FEATURES.slice(2);
const FEATURE_WORDS = ['the river', 'the shore', 'palms', 'skulls', 'campfires', 'cannons'];
const CLUES = ['It is north of the river.', 'It is south of the river.', 'It is on the shore.', 'It is inland.', 'There is a palm tree.', 'There is no palm tree.', 'There is a skull.', 'There is no skull.',
  'There is a campfire.', 'There is no campfire.', 'There is a cannon.', 'There is no cannon.'];
const CAPTIONS = ['Look at that face.', 'A likely story.', 'The parrot raises an eyebrow.', 'Sweating, or just the weather?'];
const PEEKS = { sand: 'SAND. Only sand.', chest: 'CHEST. Too heavy.', empty: 'EMPTY. As stamped.', squabble: 'SQUABBLE. No dig.', beach: 'OVERSLEPT. No dig.' };
const TIE_NOTE = 'Sending it most often wins ties.';
const NORTH = 0b000000111111, SHORE = 0b110000001111;
const AWARDS = { liar: 'Longest Time Spent Lying About Sand', forger: 'Most Shameless Forgery', fool: 'Most Trusting Fool', crasher: 'Party Crasher', monkeys: 'Friend of the Monkeys', postmaster: 'Postmaster General', inspector: 'Chief Inspector of Sand', parrot: 'Participation Parrot' };

// ---------- small helpers ----------
const has = (mask, i) => ((mask >> i) & 1) === 1;
const bits = (m) => { let n = 0; for (; m; m &= m - 1) n++; return n; };
const list = (m) => SPOTS.map((s) => s.id).filter((i) => has(m, i));
const maskOf = (ids) => ids.reduce((m, i) => m | (1 << i), 0);
const clueMask = (masks, c) => (c & 1 ? ALL & ~masks[c >> 1] : masks[c >> 1]);
const truths = (masks, spot) => masks.map((m, f) => f * 2 + (has(m, spot) ? 0 : 1)); // the six statements that are true of a spot
const isInt = (n, a, b) => Number.isInteger(n) && n >= a && n <= b;
const clueView = (c) => ({ id: c, feature: FEATURES[c >> 1], yes: !(c & 1), text: CLUES[c] });

// ---------- island generator ----------
const FOURS = []; for (let m = 0; m < 64; m++) if (bits(m) === 4) FOURS.push([0, 1, 2, 3, 4, 5].filter((f) => has(m, f)));
const RESERVE = { masks: [NORTH, SHORE, maskOf([0, 1, 4, 5, 7, 10, 11]), maskOf([0, 3, 6, 7, 9]), maskOf([0, 2, 5, 7, 8, 11]), maskOf([1, 3, 5, 6, 9, 10])], chest: 1, clues: [0, 2, 4, 7] };
function fair(masks, clues, chest) {
  const m = clues.map((c) => clueMask(masks, c));
  if (new Set(clues.map((c) => c >> 1)).size !== 4) return false;
  for (let i = 0; i < 4; i++) { const n = bits(m[i]); if (n < SIZE_MIN || n > SIZE_MAX) return false; }
  for (let i = 0; i < 4; i++) for (let j = i + 1; j < 4; j++) if (bits(m[i] & m[j]) < PAIR_MIN) return false;
  for (let i = 0; i < 4; i++) if (bits(m.reduce((a, x, k) => (k === i ? a : a & x), ALL)) < TRIPLE_MIN) return false;
  return (m[0] & m[1] & m[2] & m[3]) === 1 << chest;
}
// The map is public, so it must not give the chest away: at least CHESTS_MIN spots could hide it. Earlier chest spots are
// not avoided either, because that would be a hint that nobody is told about.
function makeIsland(rng) {
  for (let tries = 0; tries < 20000; tries++) {
    const masks = [NORTH, SHORE, ...ICONS.map(() => maskOf(rng.shuffle(SPOTS.map((s) => s.id)).slice(0, rng.range(5, 7))))], good = [];
    for (const { id } of SPOTS) { const t = truths(masks, id), sets = FOURS.map((f) => f.map((i) => t[i])).filter((c) => fair(masks, c, id)); if (sets.length) good.push({ chest: id, sets }); }
    if (good.length < CHESTS_MIN) continue;
    const g = rng.pick(good);
    return { masks, chest: g.chest, clues: rng.shuffle(rng.pick(g.sets)) };
  }
  return { masks: RESERVE.masks.slice(), chest: RESERVE.chest, clues: rng.shuffle(RESERVE.clues) };
}
// Two clues true of the named spot. Deliberately knows nothing about the chest. Wordings the sender was sent earlier come last, so that
// they stay on offer as second-hand clues. If the sender's own clue does not fit the spot, one forgery does not fit it either:
// otherwise a clue that does not fit would prove that its sender is honest.
function dealForgeries(rng, masks, spot, receiverClue, senderClue, got = []) {
  const fit = (c) => bits(clueMask(masks, c) & clueMask(masks, receiverClue)), fresh = (c) => !got.includes(c), good = (c) => fit(c) >= FIT_MIN, fair2 = (c) => fit(c) >= 2;
  const tests = [(c) => fresh(c) && good(c), (c) => fresh(c) && fair2(c), good, fair2, () => true], out = [];
  const deal = (pool, n) => { for (const test of tests) for (const c of rng.shuffle(pool.filter((x) => !out.includes(x) && test(x)))) if (out.length < n) out.push(c); };
  const pool = truths(masks, spot).filter((c) => c >> 1 !== receiverClue >> 1 && c !== senderClue), odd = !has(clueMask(masks, senderClue), spot);
  deal(pool, odd ? 1 : 2);
  if (odd) deal(pool.map((c) => c ^ 1).filter((c) => c !== senderClue && c >> 1 !== out[0] >> 1), 2);
  return rng.shuffle(out);
}

// ---------- time: every phase change goes through go(), which also keeps count of real talking time ----------
function tick(s, ctx) {
  if (!s.span) return;
  const left = ctx.timeLeft();
  s.clock += left == null || !s.span.full ? s.span.ms : Math.round(s.span.ms * Math.min(1, Math.max(0, 1 - left / s.span.full)));
  s.span = null;
}
function go(s, ctx, phase, ms) { tick(s, ctx); s.phase = phase; if (ms) { ctx.timer(ms, phase); s.span = { ms, full: ctx.timeLeft() || 0 }; } else ctx.clearTimer(); }

// ---------- the island ----------
function startIsland(s, ctx) {
  const isle = makeIsland(ctx.rng);
  Object.assign(s, { isle, day: 1, bottles: [], digs: [], walks: [], outcomes: [], holes: [], stamps: [], lanes: [], pities: [], gossips: [], rum: [], ended: null,
    fedUp: [], nextFedUp: [], couldBe: ALL, shore: ctx.rng.int(100000), lieAt: [null, null, null, null], tipsyDay: s.options.tipsy ? ctx.rng.range(1, 2) : 0,
    crosses: [[], [], [], []], switches: [[], [], [], []], result: null, shown: 0, speaker: null, queue: [] });
  ctx.emit('island', { n: s.island + 1, value: value(s) });
  go(s, ctx, 'island', T.island);
}
const value = (s) => s.values[s.island];
const known = (s) => s.stamps.map((e) => e.spot);
const stampedMask = (s) => maskOf(known(s));
const today = (s) => s.bottles.filter((b) => b.day === s.day);
const blocked = (s, seat) => { const l = s.lanes.find((x) => x.day === s.day - 1 && x.from === seat); return l ? l.to : null; };

function startBottles(s, ctx) { s.write = SEATS.map(() => ({ to: null, spot: null, cards: [], sealed: false })); s.grace = false; go(s, ctx, 'bottle', s.island === 0 && s.day === 1 ? T.firstBottle : T.bottle); }
function dealCards(s, seat, rng) {
  const w = s.write[seat], own = s.isle.clues[seat], got = s.bottles.filter((b) => b.to === seat && b.day < s.day);
  const cards = [{ id: 'own', kind: 'own', clue: own, bottle: null }];
  dealForgeries(rng, s.isle.masks, w.spot, s.isle.clues[w.to], own, got.map((b) => b.clue)).forEach((clue, i) => cards.push({ id: 'forged' + (i + 1), kind: 'forged', clue, bottle: null }));
  for (const b of got) if (!cards.some((c) => c.clue === b.clue)) cards.push({ id: 'passed' + b.id, kind: 'passed', clue: b.clue, bottle: b.id });
  w.cards = cards;
}
function seal(s, seat, card) {
  const w = s.write[seat], src = card.bottle == null ? null : s.bottles.find((b) => b.id === card.bottle);
  w.sealed = card.id;
  if (card.kind === 'forged') s.forgeries[seat]++;
  if (card.kind === 'own') s.trueClues[seat]++; // breaks ties
  return { id: s.day * 10 + seat, day: s.day, from: seat, to: w.to, spot: w.spot, clue: card.clue, card: card.kind, passedFrom: src ? src.from : null, forged: card.kind === 'forged' || !!(src && src.forged) };
}
function deliver(s, ctx) {
  s.bottles.push(...s.outbox.sort((a, b) => a.from - b.from)); s.outbox = [];
  s.rum = SEATS.filter((i) => !s.write[i].sealed);
  const post = today(s);
  post.forEach((b) => { s.lanes.push({ day: s.day, from: b.from, to: b.to }); s.stats[b.to].postmaster++; });
  const lonely = SEATS.filter((i) => !post.some((b) => b.to === i));
  for (const i of lonely) s.pities.push({ seat: i, day: s.day, spot: pity(s, i, ctx.rng) });
  ctx.emit('deliver', { lanes: s.lanes.filter((l) => l.day === s.day), parrotTo: lonely, rum: s.rum });
  go(s, ctx, 'delivery', T.delivery);
}
function pity(s, seat, rng) {
  const own = clueMask(s.isle.masks, s.isle.clues[seat]), stamped = stampedMask(s);
  const sand = maskOf(s.digs.filter((d) => d.seat === seat && d.code === 'sand').map((d) => d.spot)), told = maskOf(s.pities.filter((p) => p.seat === seat).map((p) => p.spot));
  const open = own & ~stamped & ~sand & ~told;
  if (bits(open) >= PITY_MIN) return rng.pick(list(open & ~(1 << s.isle.chest)));
  const out = list(ALL & ~stamped & ~open & ~(1 << s.isle.chest)), fresh = out.filter((x) => !has(told, x));
  return rng.pick(fresh.length ? fresh : out.length ? out : list(stamped));
}

// ---------- the parrot ----------
const squabbled = (s) => maskOf(s.digs.filter((d) => d.code === 'squabble').map((d) => d.spot));
function gossipFacts(s) {
  const post = today(s), forged = post.filter((b) => b.forged), named = post.map((b) => b.spot), lone = maskOf(s.holes.map((h) => h.spot));
  const found = s.digs.some((d) => d.code === 'chest'), trod = squabbled(s); // a squabbling pair stood there too, without learning anything
  const knows = (b) => !has(clueMask(s.isle.masks, s.isle.clues[b.from]), b.spot) || s.digs.some((d) => d.seat === b.from && d.spot === b.spot && d.code === 'sand');
  const tipped = post.some((b) => s.pities.some((p) => p.seat === b.from && p.spot === b.spot && p.day < s.day) || s.digs.some((d) => d.seat === b.from && d.code === 'chest' && d.spot !== b.spot)); // the parrot itself had told them, or they have stood on the chest elsewhere
  return { post, forged, named, lone, trod, found, tipped, knows: post.some(knows), forgers: [...new Set(forged.map((b) => b.from))], features: [...new Set(forged.map((b) => b.clue >> 1))], passed: post.some((b) => b.card === 'passed'), kinds: new Set(named).size };
}
function gossipLines(s, rng, lie) { // every line that is true today (or, for a tipsy parrot, false today)
  const f = gossipFacts(s), n = f.post.length, out = [], add = (code, weight, truth, parts) => { if (truth !== lie && parts) out.push({ code, weight, parts }); };
  const pair = (a, b) => [{ seat: Math.min(a, b) }, ' or ', { seat: Math.max(a, b) }, ' sent a forged clue. Maybe both!'];
  add('G1', 3, f.forged.length > 0, ['At least one clue today is FORGED!']);
  const counts = [2, 3, 4].filter((k) => k <= n && (k === f.forged.length) !== lie);
  if (counts.length) add('G2', 2, !lie, [`Exactly ${rng.pick(counts)} clues today are forged!`]);
  add('G3', 3, !f.forged.length, ['Every clue today is genuine! Disgusting.']);
  const says = lie ? list(ALL & ~maskOf(f.named) & ~stampedMask(s)) : f.named;
  if (says.length) add('G4', 3, !lie, ["Somebody's bottle says ", { spot: rng.pick(says) }, '!']);
  add('G5', 3, f.kinds < n, n >= 2 ? ['Two bottles name the same spot!'] : null);
  add('G6', 1, f.kinds === n, n >= 3 ? ['Every bottle names a different spot!'] : null);
  const about = FEATURES.map((_, i) => i).filter((i) => f.features.includes(i) !== lie);
  if (about.length) add('G7', 3, !lie, [`Somebody has a forged clue about ${FEATURE_WORDS[rng.pick(about)]}!`]);
  add('G8', 2, f.passed, ['Somebody passed on second-hand news!']);
  const suspects = SEATS.filter((i) => f.forgers.includes(i) !== lie);
  if (suspects.length > (lie ? 1 : 0)) { const a = rng.pick(suspects), b = rng.pick((lie ? suspects : SEATS).filter((i) => i !== a)); add('G9', 3, !lie, pair(a, b)); }
  add('G10', 4, f.knows || (lie && f.tipped), ['Somebody is recommending a spot they KNOW is wrong!']);
  if (!lie && !s.options.tipsy) {
    if (f.found && bits(s.couldBe & f.lone) >= 3) add('G11', 3, true, ['Somebody here has already stood on the chest!']);
    if (!f.found && !has(f.trod, s.isle.chest) && f.lone && bits(s.couldBe & ~f.lone & ~f.trod) >= 3) add('G12', 2, true, ['Nobody has stood on the chest yet!']);
  }
  return out;
}
function squawk(s, ctx) {
  const lie = s.tipsyDay === s.day && today(s).length > 0;
  s.couldBe &= ~stampedMask(s);
  let line = { code: 'G0', parts: ['Nobody wrote a word. Squawk!'] };
  if (today(s).length) {
    const open = gossipLines(s, ctx.rng, lie).filter((l) => l.code === 'G4' || !s.gossips.some((g) => g.code === l.code));
    let r = ctx.rng.int(open.reduce((a, l) => a + l.weight, 0)); line = open.find((l) => (r -= l.weight) < 0);
  }
  const lone = maskOf(s.holes.map((h) => h.spot));
  if (line.code === 'G11') s.couldBe &= lone;
  if (line.code === 'G12') s.couldBe &= ~lone & ~squabbled(s);
  s.gossips.push({ day: s.day, code: line.code, parts: line.parts, text: line.parts.map((p) => (typeof p === 'string' ? p : p.seat != null ? s.names[p.seat] : SPOTS[p.spot].name)).join(''), lie });
  ctx.emit('squawk', { day: s.day });
  go(s, ctx, 'gossip', T.gossip);
}

// ---------- digging ----------
function march(s, ctx) {
  s.walks = SEATS.map((seat) => ({ seat, spot: s.choice[seat] })); s.outcomes = [];
  const post = today(s);
  for (const { id: spot } of SPOTS) {
    const seats = SEATS.filter((i) => s.choice[i] === spot), n = seats.length, chest = spot === s.isle.chest;
    if (!n) continue;
    let outcome, code, gains = [];
    if (n === 1) { outcome = 'hole'; code = chest ? 'chest' : 'sand'; }
    else if (n === 2 && s.fedUp.some((p) => p[0] === seats[0] && p[1] === seats[1])) outcome = code = 'squabble';
    else if (!chest) { outcome = code = 'empty'; if (n === 2) s.nextFedUp.push(seats); }
    else if (n === 4) { outcome = code = 'monkeys'; seats.forEach((i) => s.stats[i].monkeys++); }
    else {
      outcome = code = 'raised';
      gains = seats.map((seat) => { const share = n === 2 ? value(s) : Math.floor(value(s) / 2), bonus = s.digs.some((d) => d.seat === seat && d.code === 'chest') ? FINDER_BONUS[s.island] : 0; return { seat, share, bonus, total: share + bonus }; });
      seats.forEach((i) => { if (!post.some((b) => b.spot === spot && (b.from === i || b.to === i))) s.stats[i].crasher++; });
    }
    s.outcomes.push({ spot, seats, outcome, gains });
    for (const seat of seats) s.digs.push({ seat, day: s.day, spot, code });
  }
  for (const seat of SEATS) {
    if (s.choice[seat] == null) { s.digs.push({ seat, day: s.day, spot: null, code: 'beach' }); continue; }
    if (s.digs.some((d) => d.seat === seat && d.day === s.day && d.code === 'sand')) s.stats[seat].inspector++;
    if (post.some((b) => b.to === seat && b.spot === s.choice[seat] && b.forged)) s.stats[seat].fool++;
  }
  for (const b of post) if (b.card === 'forged' && s.choice[b.to] === b.spot) s.stats[b.from].forger++;
  ctx.emit('march', { walks: s.walks });
  go(s, ctx, 'march', T.march);
}
function dug(s, ctx) {
  const big = s.outcomes.find((o) => o.outcome === 'raised' || o.outcome === 'monkeys');
  for (const o of s.outcomes) {
    if (o.outcome === 'hole') s.holes.push({ id: s.day * 10 + o.seats[0], day: s.day, seat: o.seats[0], spot: o.spot, said: null });
    if (o.outcome === 'empty') s.stamps.push({ spot: o.spot, day: s.day });
  }
  s.ended = big ? big.outcome : s.day === DAYS ? 'tide' : null;
  ctx.emit('dug', { outcomes: s.outcomes, ended: s.ended });
  go(s, ctx, 'dug', big ? T.dugBig : s.outcomes.length > 2 ? T.dugMany : T.dug);
}
function afterDug(s, ctx) {
  if (s.ended) return inquest(s, ctx);
  const start = (s.island + 1 + s.day) % 4;
  s.queue = SEATS.map((i) => (start + i) % 4).filter((i) => s.outcomes.some((o) => o.outcome === 'hole' && o.seats[0] === i));
  if (!s.queue.length) return sunset(s, ctx);
  s.peeked = [false, false, false, false]; s.lit = false; ctx.emit('peek', { day: s.day }); go(s, ctx, 'peek', T.peek);
}
function nextSpeaker(s, ctx) {
  if (!s.queue.length) { s.speaker = null; return sunset(s, ctx); }
  const seat = s.queue.shift(), h = s.holes.find((x) => x.day === s.day && x.seat === seat);
  s.speaker = { seat, spot: h.spot, said: null, caption: ctx.rng.pick(CAPTIONS) };
  ctx.emit('spotlight', { seat, spot: h.spot }); go(s, ctx, 'spotlight', T.speak);
}
function speak(s, ctx, said) {
  const p = s.speaker; tick(s, ctx);
  p.said = said; s.holes.find((x) => x.day === s.day && x.seat === p.seat).said = said;
  if (said === 'sand' && p.spot === s.isle.chest && s.lieAt[p.seat] == null) s.lieAt[p.seat] = s.clock;
  ctx.emit('speak', { seat: p.seat, spot: p.spot, said }); go(s, ctx, 'spotlight', T.said);
}
function sunset(s, ctx) { ctx.emit('sunset', { day: s.day }); go(s, ctx, 'sunset', T.sunset); }
function nextDay(s, ctx) { s.day++; s.fedUp = s.nextFedUp; s.nextFedUp = []; s.walks = []; s.outcomes = []; s.rum = []; startBottles(s, ctx); }

// ---------- the Inquest ----------
function inquest(s, ctx) {
  tick(s, ctx);
  const big = s.outcomes.find((o) => o.outcome === 'raised'), gains = big ? big.gains : [];
  SEATS.forEach((i) => { if (s.lieAt[i] != null) s.stats[i].liar += s.clock - s.lieAt[i]; });
  const alone = s.ended === 'tide' ? s.outcomes.find((o) => o.spot === s.isle.chest && o.outcome === 'hole') : null;
  s.result = { spot: s.isle.chest, outcome: s.ended, day: s.day, gains, sympathy: alone ? alone.seats[0] : null, missed: missed(s) };
  ctx.emit('chest', { spot: s.isle.chest, outcome: s.ended }); go(s, ctx, 'inquest-chest', T.chest);
}
const missed = (s) => { // pairs too fed up to notice that they were standing on the chest
  const on = s.digs.filter((d) => d.code === 'squabble' && d.spot === s.isle.chest);
  return [...new Set(on.map((d) => d.day))].map((day) => ({ day, seats: on.filter((d) => d.day === day).map((d) => d.seat) }));
};
const spoken = (s) => s.holes.filter((h) => h.said);
function inquestNext(s, ctx) {
  const steps = { 'inquest-clues': 4, 'inquest-bottles': s.day, 'inquest-lines': spoken(s).length }, order = ['inquest-clues', 'inquest-bottles', 'inquest-lines', 'inquest-scores'];
  let phase = s.phase;
  if (steps[phase] && s.shown < steps[phase]) s.shown++;
  else { phase = order[order.indexOf(phase) + 1]; if (phase === 'inquest-lines' && !s.holes.length) phase = 'inquest-scores'; s.shown = phase === 'inquest-lines' ? 0 : 1; }
  if (phase === 'inquest-clues') { ctx.emit('clue', { n: s.shown }); return go(s, ctx, phase, s.shown === 4 ? T.cluesEnd : T.clue); }
  if (phase === 'inquest-bottles') { ctx.emit('bottles', { day: s.shown }); return go(s, ctx, phase, s.bottles.some((b) => b.day === s.shown) ? T.bottlesDay : T.clue); }
  if (phase === 'inquest-lines') { if (s.shown) { const l = lineView(s, spoken(s)[s.shown - 1]); ctx.emit('line', { n: s.shown, seat: l.seat, lie: l.lie }); } return go(s, ctx, phase, s.shown ? T.line : T.linesStart + (s.holes.some((h) => !h.said) ? T.unspoken : 0)); }
  s.before = s.gold.slice();
  s.result.gains.forEach((g) => { s.gold[g.seat] += g.total; });
  s.log.push({ n: s.island + 1, value: value(s), spot: s.isle.chest, outcome: s.ended, day: s.day, gains: s.result.gains });
  ctx.emit('scores', { gold: s.gold }); go(s, ctx, 'inquest-scores', T.scores);
}
function lineView(s, h) { const truth = h.spot === s.isle.chest ? 'chest' : 'sand'; return { ...h, truth, lie: h.said === 'sand' ? truth === 'chest' : h.said === 'found' ? truth === 'sand' : false }; }
function bottleTruth(s, b) { const fits = has(clueMask(s.isle.masks, b.clue), s.isle.chest); return { id: b.id, day: b.day, from: b.from, to: b.to, spot: b.spot, clue: clueView(b.clue), passedFrom: b.passedFrom, stamp: !b.forged ? 'genuine' : fits ? 'accident' : 'forged', rightSpot: b.spot === s.isle.chest }; }

// ---------- the ending ----------
function giveAwards(s) {
  const taken = {};
  for (const key of ['liar', 'forger', 'fool', 'crasher', 'monkeys', 'postmaster', 'inspector']) {
    const free = SEATS.filter((i) => !taken[i]), best = Math.max(0, ...free.map((i) => s.stats[i][key]));
    if (key === 'liar' ? best >= 1000 : best >= 1) taken[free.find((i) => s.stats[i][key] === best)] = { key, amount: best };
  }
  s.awards = SEATS.map((seat) => { const a = taken[seat] || { key: 'parrot', amount: 0 }; return { seat, key: a.key, title: AWARDS[a.key], amount: a.key === 'liar' ? Math.round(a.amount / 1000) : a.amount, because: because(a) }; });
}
function because({ key, amount: n }) {
  const x = (one, many) => (n === 1 ? one : many.replace('#', n));
  if (key === 'liar') { const sec = Math.round(n / 1000), m = Math.floor(sec / 60); return `Stood by a barefaced lie for ${m ? m + ' min ' : ''}${sec % 60} s.`; }
  return { forger: x('One forgery sent a captain exactly where it said.', '# forgeries sent captains exactly where they said.'), fool: x('Followed a forged bottle once, full of hope.', 'Followed forged bottles # times, full of hope every time.'),
    crasher: x('Turned up at a chest without any invitation.', 'Turned up at # chests without any invitation.'), monkeys: x('Left the ship to the monkeys once.', 'Left the ship to the monkeys # times.'),
    postmaster: x('Received one bottle.', 'Received # bottles.'), inspector: x('Dug one hole alone and confirmed: sand.', 'Dug # holes alone and confirmed: sand.'), parrot: 'Was definitely there. The parrot saw it.' }[key];
}
function winners(s) { // most gold; if level, whoever sent their OWN TRUE clue most often; if still level, a shared crown
  const top = Math.max(...s.gold), tied = SEATS.filter((i) => s.gold[i] === top), most = Math.max(...tied.map((i) => s.trueClues[i]));
  return tied.filter((i) => s.trueClues[i] === most);
}
const names = (s, seats) => { const n = seats.map((i) => s.names[i]); return n.length < 2 ? n.join('') : n.slice(0, -1).join(', ') + ' and ' + n[n.length - 1]; };

// ---------- who must act ----------
function waiting(s) {
  if (s.phase === 'harbour') return SEATS.filter((i) => !s.aboard[i]);
  if (s.phase === 'bottle') return SEATS.filter((i) => !s.write[i].sealed);
  if (s.phase === 'scheme') return SEATS.filter((i) => !s.ready[i]);
  if (s.phase === 'dig') return SEATS.filter((i) => s.choice[i] == null);
  if (s.phase === 'peek') return s.lit ? [] : SEATS.slice(); // all four until the end, so nobody is seen to stare
  if (s.phase === 'spotlight' && !s.speaker.said) return [s.speaker.seat];
  return [];
}
const SKIP = ['island', 'gossip', 'scheme', 'sunset', 'inquest-chest', 'inquest-clues', 'inquest-bottles', 'inquest-lines', 'inquest-scores', 'ceremony'];
const canSkip = (s) => SKIP.includes(s.phase) || (s.phase === 'spotlight' && !!s.speaker.said);
// a second quick press on Next must not swallow the talk, the scoreboard or the new island that has just begun
const justBegun = (s, ctx) => ['scheme', 'island', 'inquest-scores'].includes(s.phase) && !!s.span && s.span.ms * (1 - ctx.timeLeft() / s.span.full) < 1500;
const NOTEBOOK = ['island', 'bottle', 'delivery', 'gossip', 'scheme', 'dig', 'march', 'dug', 'peek', 'spotlight', 'sunset'];
const postOpen = (s) => !['island', 'bottle', 'delivery'].includes(s.phase); // today's post has been read out to its receivers
const digOpen = (s) => ['peek', 'spotlight', 'sunset'].includes(s.phase);
const received = (s, seat) => s.bottles.filter((b) => b.to === seat && (b.day < s.day || postOpen(s)));

function forward(s, ctx) { // the current phase is over
  switch (s.phase) {
    case 'harbour': s.values = VALUES[s.options.long ? 'long' : 'standard'].slice(); return startIsland(s, ctx);
    case 'island': return startBottles(s, ctx);
    case 'bottle': return deliver(s, ctx);
    case 'delivery': return squawk(s, ctx);
    case 'gossip': s.ready = [false, false, false, false]; return go(s, ctx, 'scheme', T.scheme);
    case 'scheme': s.choice = [null, null, null, null]; s.grace = false; ctx.emit('shovels', { day: s.day }); return go(s, ctx, 'dig', T.dig);
    case 'dig': return march(s, ctx);
    case 'march': return dug(s, ctx);
    case 'dug': return afterDug(s, ctx);
    case 'peek':
      if (s.lit) return nextSpeaker(s, ctx);
      s.lit = true; ctx.emit('lamps', { day: s.day }); return go(s, ctx, 'peek', T.lampsLit);
    case 'spotlight': return s.speaker.said ? nextSpeaker(s, ctx) : speak(s, ctx, 'silent');
    case 'sunset': return nextDay(s, ctx);
    case 'inquest-chest': case 'inquest-clues': case 'inquest-bottles': case 'inquest-lines': return inquestNext(s, ctx);
    case 'inquest-scores':
      if (s.island + 1 < s.values.length) { s.island++; return startIsland(s, ctx); }
      giveAwards(s); s.shown = 0; ctx.emit('ceremony'); return go(s, ctx, 'ceremony', T.linesStart);
    case 'ceremony':
      if (s.shown < 4) { s.shown++; ctx.emit('award', { seat: s.shown - 1 }); return go(s, ctx, 'ceremony', T.award); }
      ctx.emit('crown', { winners: winners(s) }); return go(s, ctx, 'crowned', 0);
  }
}

// ---------- contract ----------
module.exports = {
  init(ctx) {
    const s = { phase: 'harbour', names: ctx.players.map((p) => p.name), epithets: ctx.rng.shuffle(EPITHETS).slice(0, 4), options: { long: false, tipsy: false }, values: VALUES.standard.slice(),
      aboard: [false, false, false, false], gold: [0, 0, 0, 0], before: [0, 0, 0, 0], forgeries: [0, 0, 0, 0], trueClues: [0, 0, 0, 0], island: 0, log: [], outbox: [], clock: 0, span: null, awards: [],
      stats: SEATS.map(() => ({ liar: 0, forger: 0, fool: 0, crasher: 0, monkeys: 0, postmaster: 0, inspector: 0 })), isle: null, day: 0, grace: false, shown: 0, lit: false };
    go(s, ctx, 'harbour', T.harbour);
    return s;
  },

  action(s, seat, a, ctx) {
    const player = SEATS.includes(seat);
    if (a.type === 'options') {
      if (s.phase !== 'harbour') return 'The voyage has already begun.';
      if (typeof a.long !== 'boolean' || typeof a.tipsy !== 'boolean') return 'Choose one of the switches.';
      s.options = { long: a.long, tipsy: a.tipsy }; s.values = VALUES[a.long ? 'long' : 'standard'].slice(); return;
    }
    if (a.type === 'next') {
      if (player) return 'Only the table can hurry things along.';
      if (!canSkip(s) || justBegun(s, ctx)) return 'Not just yet.';
      return void forward(s, ctx);
    }
    if (!player) return 'Use your own phone for that.';
    switch (a.type) {
      case 'aboard':
        if (s.phase !== 'harbour') return 'You are already at sea.';
        if (s.aboard[seat]) return 'You are already aboard.';
        s.aboard[seat] = true; ctx.emit('aboard', { seat }); if (!waiting(s).length) forward(s, ctx); return;
      case 'address': {
        if (s.phase !== 'bottle') return 'This is not the time for writing.';
        const w = s.write[seat];
        if (w.spot != null) return 'Your captain and spot are already locked.';
        if (!isInt(a.to, 0, 3) || a.to === seat) return 'Choose another captain.';
        if (a.to === blocked(s, seat)) return `You wrote to ${s.names[a.to]} yesterday. Pick someone else.`;
        if (!isInt(a.spot, 0, 11)) return 'Choose a spot on the map.';
        if (known(s).includes(a.spot)) return 'That spot is stamped EMPTY.';
        w.to = a.to; w.spot = a.spot; dealCards(s, seat, ctx.rng); return;
      }
      case 'seal': {
        if (s.phase !== 'bottle') return 'This is not the time for writing.';
        const w = s.write[seat], card = w.cards.find((c) => c.id === a.card);
        if (w.sealed) return 'Your bottle is already corked.';
        if (w.spot == null) return 'Choose a captain and a spot first.';
        if (!card) return 'Choose one of your clue cards.';
        s.outbox.push(seal(s, seat, card)); ctx.emit('sealed', { seat }); if (!waiting(s).length) forward(s, ctx); return;
      }
      case 'ready':
        if (s.phase !== 'scheme') return 'Not just now.';
        if (typeof a.on !== 'boolean') return 'Ready or not?';
        if (s.ready[seat] === a.on) return;
        s.ready[seat] = a.on; ctx.emit('ready', { seat, on: a.on }); if (!waiting(s).length) forward(s, ctx); return;
      case 'dig':
        if (s.phase !== 'dig') return 'This is not the time for digging.';
        if (s.choice[seat] != null) return 'Your shovel is ready. No changes.';
        if (!isInt(a.spot, 0, 11)) return 'Choose a spot on the map.';
        if (known(s).includes(a.spot)) return 'That spot is stamped EMPTY.';
        s.choice[seat] = a.spot; ctx.emit('shovel', { seat }); if (!waiting(s).length) forward(s, ctx); return;
      case 'peekDone':
        if (s.phase !== 'peek' || s.lit) return 'There is nothing to peek at now.';
        s.peeked[seat] = true; if (s.peeked.every(Boolean)) forward(s, ctx); return;
      case 'speak':
        if (s.phase !== 'spotlight' || s.speaker.seat !== seat) return 'The spotlight is not on you.';
        if (s.speaker.said) return 'You have said your piece.';
        if (a.line !== 'sand' && a.line !== 'found') return 'Choose one of the two lines.';
        return speak(s, ctx, a.line);
      case 'switch': case 'cross': {
        if (!NOTEBOOK.includes(s.phase)) return 'Your notebook is closed for now.';
        if (typeof a.on !== 'boolean') return 'On or off?';
        const book = a.type === 'switch' ? s.switches[seat] : s.crosses[seat], id = a.type === 'switch' ? a.bottle : a.spot;
        if (a.type === 'switch' ? !received(s, seat).some((b) => b.id === id) : !isInt(id, 0, 11)) return a.type === 'switch' ? 'You have no such bottle.' : 'Choose a spot on the map.';
        const at = book.indexOf(id);
        if (a.on && at < 0) book.push(id); if (!a.on && at >= 0) book.splice(at, 1);
        return;
      }
      default: return 'You cannot do that.';
    }
  },

  timeout(s, name, ctx) {
    if ((s.phase === 'bottle' || s.phase === 'dig') && !s.grace) { s.grace = true; ctx.emit('bell', { phase: s.phase }); return go(s, ctx, s.phase, s.phase === 'bottle' ? T.bottleGrace : T.digGrace); }
    if (s.phase === 'scheme') ctx.emit('bell', { phase: 'scheme' });
    forward(s, ctx);
  },

  table(s) {
    const p = s.phase, sea = p !== 'harbour', inq = p.startsWith('inquest-'), step = ['inquest-chest', 'inquest-clues', 'inquest-bottles', 'inquest-lines', 'inquest-scores'].indexOf(p), end = p === 'ceremony' || p === 'crowned';
    const v = { ...common(s), waiting: waiting(s), canSkip: canSkip(s), grace: s.grace && (p === 'bottle' || p === 'dig'), shoreSeed: sea ? s.shore : 0,
      lanes: sea ? s.lanes : [], blocked: SEATS.map((i) => (sea ? blocked(s, i) : null)), fedUp: sea ? s.fedUp : [], gossips: sea ? s.gossips.map(({ day, code, parts, text }) => ({ day, code, parts, text })) : [],
      parrotTo: sea && !['island', 'bottle'].includes(p) ? s.pities.filter((x) => x.day === s.day).map((x) => x.seat) : [], rum: sea ? s.rum : [],
      lamps: p === 'harbour' ? s.aboard : p === 'bottle' ? s.write.map((w) => !!w.sealed) : p === 'scheme' ? s.ready : p === 'dig' ? s.choice.map((c) => c != null) : p === 'peek' ? SEATS.map(() => s.lit) : null,
      walks: ['march', 'dug'].includes(p) ? s.walks : [], outcomes: p === 'dug' ? s.outcomes : [], ended: sea ? s.ended : null,
      speaker: p === 'spotlight' ? s.speaker : null, upNext: p === 'spotlight' || p === 'peek' ? s.queue : [], inquest: null, ceremony: null };
    if (inq) {
      let left = ALL;
      const clues = SEATS.map((seat) => { const c = s.isle.clues[seat], m = clueMask(s.isle.masks, c), crossed = list(left & ~m); left &= m; return { seat, clue: clueView(c), crossed, left: list(left) }; });
      const days = []; for (let d = 1; d <= s.day; d++) { const g = s.gossips.find((x) => x.day === d); days.push({ day: d, bottles: s.bottles.filter((b) => b.day === d).map((b) => bottleTruth(s, b)), pities: s.pities.filter((x) => x.day === d).map(({ seat, spot }) => ({ seat, spot })), gossip: { text: g.text, parts: g.parts, hic: g.lie } }); }
      v.inquest = { step: step + 1, chest: s.result, clues: step < 1 ? [] : step === 1 ? clues.slice(0, s.shown) : clues, days: step < 2 ? [] : step === 2 ? days.slice(0, s.shown) : days,
        lines: step < 3 ? [] : (step === 3 ? spoken(s).slice(0, s.shown) : spoken(s)).map((h) => lineView(s, h)), linesTotal: spoken(s).length, unspoken: step < 3 ? [] : s.holes.filter((h) => !h.said).map((h) => lineView(s, h)),
        scores: step < 4 ? null : SEATS.map((seat) => ({ seat, before: s.before[seat], gain: s.gold[seat] - s.before[seat], after: s.gold[seat] })) };
    }
    if (end) v.ceremony = { awards: s.awards.slice(0, p === 'crowned' ? 4 : s.shown), winners: p === 'crowned' ? winners(s) : [], forgeries: s.forgeries, trueClues: s.trueClues };
    return v;
  },

  phone(s, seat) {
    const p = s.phase, book = NOTEBOOK.includes(p), yours = waiting(s).includes(seat);
    const v = { ...common(s), yourMove: yours, seat, clue: book ? clueView(s.isle.clues[seat]) : null, map: [], spotsLeft: 0, contradiction: false, bottlesIn: [], bottlesOut: [], pities: [], results: [], postDue: null,
      blocked: book ? blocked(s, seat) : null, fedUpWith: null, aboard: s.aboard[seat], write: null, ready: p === 'scheme' ? s.ready.slice() : null, dig: null, peek: null, spotlight: null, island: null, award: null, winners: null };
    if (book) {
      const pair = s.fedUp.find((x) => x.includes(seat)), masks = s.isle.masks, got = received(s, seat), on = got.filter((b) => s.switches[seat].includes(b.id)), pit = s.pities.filter((x) => x.seat === seat && (x.day < s.day || postOpen(s)));
      const own = clueMask(masks, s.isle.clues[seat]), belief = on.reduce((m, b) => m & clueMask(masks, b.clue), ALL), empty = stampedMask(s), told = maskOf(pit.map((x) => x.spot)), crossed = maskOf(s.crosses[seat]), left = own & belief & ~empty & ~told;
      v.fedUpWith = pair ? pair.find((x) => x !== seat) : null;
      v.map = SPOTS.map(({ id }) => ({ spot: id, clueSaysNo: !has(own, id), switchSaysNo: !has(belief, id), empty: has(empty, id), pity: has(told, id), crossed: has(crossed, id), possible: has(left & ~crossed, id) }));
      v.spotsLeft = bits(left & ~crossed); v.contradiction = on.length > 0 && !left;
      v.bottlesIn = got.map((b) => ({ id: b.id, day: b.day, from: b.from, spot: b.spot, clue: clueView(b.clue), on: s.switches[seat].includes(b.id) }));
      v.bottlesOut = [...s.bottles, ...s.outbox].filter((b) => b.from === seat).map((b) => ({ id: b.id, day: b.day, to: b.to, spot: b.spot, clue: clueView(b.clue), card: b.card, passedFrom: b.passedFrom }));
      v.pities = pit.map((x) => ({ day: x.day, spot: x.spot, text: `No post for you. The parrot took pity: there is nothing at ${SPOTS[x.spot].name}.` }));
      v.results = s.digs.filter((d) => d.seat === seat && (d.day < s.day || digOpen(s))).map((d) => ({ day: d.day, spot: d.spot, code: d.code, text: PEEKS[d.code] }));
    }
    if (p === 'delivery') v.postDue = { bottles: today(s).filter((b) => b.to === seat).length };
    if (p === 'bottle') {
      const w = s.write[seat];
      v.write = { step: w.sealed ? 'sealed' : w.spot == null ? 'address' : 'card', captains: SEATS.filter((i) => i !== seat && i !== blocked(s, seat)), spots: list(ALL & ~stampedMask(s)), to: w.to, spot: w.spot, sealedCard: w.sealed || null, grace: s.grace, tieNote: TIE_NOTE,
        cards: w.cards.map((c) => ({ id: c.id, kind: c.kind, clue: clueView(c.clue), from: s.bottles.filter((b) => b.to === seat && b.day < s.day && b.clue === c.clue).map((b) => b.from).filter((x, i, l) => l.indexOf(x) === i), fits: has(clueMask(s.isle.masks, c.clue), w.spot) })) };
    }
    if (p === 'dig') v.dig = { spots: list(ALL & ~stampedMask(s)), choice: s.choice[seat], grace: s.grace };
    if (p === 'peek') { const r = v.results.find((x) => x.day === s.day); v.peek = { day: s.day, code: r.code, text: r.text, done: s.peeked[seat] || s.lit }; }
    if (p === 'spotlight') v.spotlight = { seat: s.speaker.seat, spot: s.speaker.spot, you: s.speaker.seat === seat, said: s.speaker.said };
    if (p === 'inquest-scores') v.island = { outcome: s.ended, before: s.before[seat], gain: s.gold[seat] - s.before[seat], after: s.gold[seat] };
    if (p === 'crowned' || (p === 'ceremony' && s.shown > seat)) v.award = s.awards[seat];
    if (p === 'crowned') v.winners = winners(s);
    return v;
  },

  over(s) {
    if (s.phase !== 'crowned') return null;
    const w = winners(s), top = Math.max(...s.gold), tied = SEATS.filter((i) => s.gold[i] === top), who = names(s, w);
    const second = Math.max(...SEATS.filter((i) => !tied.includes(i)).map((i) => s.gold[i]), 0), lead = top - second;
    let headline = tied.length > 1 ? `Admiral ${who}, crowned for honesty!` : lead <= 2 ? `Admiral ${who}, by a whisker!` : lead >= 12 ? `Admiral ${who} left nothing but sand!` : `Admiral ${who} rules the waves!`;
    if (!top) headline = `No gold at all! ${who} ${w.length > 1 ? 'command' : 'commands'} an empty ship.`;
    else if (w.length > 1) headline = `${who} share one enormous hat!`;
    const why = tied.length < 2 ? '' : ` A tie! Most own true clues sent wins: ${tied.map((i) => `${s.names[i]} ${s.trueClues[i]}`).join(', ')}.${w.length > 1 ? ' Still level!' : ''}`;
    return { headline, detail: `Gold: ${SEATS.map((i) => `${s.names[i]} ${s.gold[i]}`).join(', ')}.${why}`, winners: w };
  },

  bot,
  internals: { SPOTS, CLUES, FEATURES, RESERVE, T, VALUES, clueMask, truths, bits, list, maskOf, fair, makeIsland, dealForgeries, gossipFacts, gossipLines, startIsland, winners, FINDER_BONUS },
};

function common(s) {
  const sea = s.phase !== 'harbour';
  return { phase: s.phase, options: s.options, voyage: { island: s.island + 1, islands: s.values.length, value: value(s), values: s.values, finder: FINDER_BONUS[s.island], log: s.log }, day: s.day, days: DAYS,
    captains: SEATS.map((seat) => ({ seat, epithet: s.epithets[seat], gold: s.gold[seat] })),
    spots: SPOTS.map((x) => { const icon = (i) => sea && has(s.isle.masks[2 + i], x.id); return { ...x, palm: icon(0), skull: icon(1), campfire: icon(2), cannon: icon(3) }; }),
    stamps: sea ? s.stamps : [], holes: sea ? s.holes : [] };
}

// ---------- the robot: honest enough to trust, crooked enough to regret it ----------
function fitsClue(spot, c) { const yes = c.feature === 'river' ? spot.side === 'north' : c.feature === 'shore' ? spot.coast === 'shore' : spot[c.feature]; return yes === c.yes; }
function bot(v, seat, rng) {
  if (!v || !v.yourMove) return null;
  const names = v.spots.map((x) => x.id), empty = v.stamps.map((e) => e.spot), found = (v.results || []).filter((r) => r.code === 'chest').map((r) => r.spot)[0];
  const sand = (v.results || []).filter((r) => r.code === 'sand').map((r) => r.spot), pity = v.pities.map((x) => x.spot);
  const believes = (b) => (b.id * 7 + b.spot * 13 + b.clue.id * 5 + seat * 3 + v.voyage.island * 11) % 10 < 6;
  const certain = names.filter((i) => v.clue && fitsClue(v.spots[i], v.clue) && !empty.includes(i) && !sand.includes(i) && !pity.includes(i));
  let think = certain;
  for (const b of v.bottlesIn.slice().reverse()) if (believes(b)) { const t = think.filter((i) => fitsClue(v.spots[i], b.clue)); if (t.length) think = t; }
  if (!think.length) think = names.filter((i) => !empty.includes(i));
  switch (v.phase) {
    case 'harbour': return { type: 'aboard' };
    case 'bottle': {
      const w = v.write;
      if (w.step === 'address') return { type: 'address', to: rng.pick(w.captains), spot: found != null ? found : rng.pick(rng.chance(0.88) ? think : w.spots) };
      const good = w.cards.filter((c) => c.fits), own = w.cards[0], forged = w.cards.filter((c) => c.kind === 'forged'), passed = good.filter((c) => c.kind === 'passed');
      if (passed.length && rng.chance(0.15)) return { type: 'seal', card: rng.pick(passed).id };
      return { type: 'seal', card: (own.fits ? rng.chance(0.7) : rng.chance(0.15)) || !forged.length ? own.id : rng.pick(forged).id };
    }
    case 'scheme': return { type: 'ready', on: true };
    case 'dig': {
      const ok = v.dig.spots;
      if (found != null) return { type: 'dig', spot: found };
      const invited = v.bottlesIn.filter((b) => b.day === v.day && certain.includes(b.spot) && b.from !== v.fedUpWith).map((b) => b.spot), mine = v.bottlesOut.filter((b) => b.day === v.day && certain.includes(b.spot) && b.to !== v.fedUpWith).map((b) => b.spot);
      if (invited.length && rng.chance(0.5)) return { type: 'dig', spot: rng.pick(invited) };
      if (mine.length && rng.chance(0.25)) return { type: 'dig', spot: rng.pick(mine) };
      const rumours = v.holes.filter((h) => h.seat !== seat && h.day < v.day && certain.includes(h.spot)).map((h) => h.spot);
      if (rumours.length && rng.chance(0.15)) return { type: 'dig', spot: rng.pick(rumours) };
      const goals = think.filter((i) => ok.includes(i)), elsewhere = ok.filter((i) => !goals.includes(i));
      if (goals.length === 1 && v.day > 1 && !invited.length && elsewhere.length && rng.chance(0.4)) return { type: 'dig', spot: rng.pick(elsewhere) }; // somebody should guard the ship
      return { type: 'dig', spot: rng.pick(goals.length ? goals : ok) };
    }
    case 'peek': return { type: 'peekDone' };
    case 'spotlight': return { type: 'speak', line: found === v.spotlight.spot ? (rng.chance(0.75) ? 'sand' : 'found') : rng.chance(0.75) ? 'sand' : 'found' };
    default: return null;
  }
}
